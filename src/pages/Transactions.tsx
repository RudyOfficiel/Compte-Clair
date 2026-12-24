import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Download,
  PiggyBank,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { Transaction } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useUI } from '../context/UIContext';
import { useSound } from '../hooks/useSound';
import {
  filterTransactions,
  getMonthOptions,
  sortTransactions,
  txDelta,
} from '../lib/finance';
import {
  formatMonthYear,
  parseISODate,
  relativeDayLabel,
  todayISO,
} from '../lib/date';
import { formatMoney, formatSignedValue, pluralize, round2 } from '../lib/format';
import { exportTransactionsCSV, saveExportFile } from '../lib/export';
import { EmptyState } from '../components/EmptyState';
import { TransactionRow } from '../components/TransactionRow';

type TypeFilter = 'all' | 'income' | 'expense' | 'savings';

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'income', label: 'Revenus' },
  { value: 'expense', label: 'Dépenses' },
  { value: 'savings', label: 'Épargne' },
];

const PAGE_SIZE = 30;

export function Transactions() {
  const transactions = useAppStore((state) => state.transactions);
  const currency = useAppStore((state) => state.settings.currency);
  const { openModal, notify } = useUI();
  const sound = useSound();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [exporting, setExporting] = useState(false);

  const monthOptions = useMemo(() => getMonthOptions(transactions), [transactions]);
  const filtered = useMemo(
    () => filterTransactions(transactions, { search, type: typeFilter, month: monthFilter }),
    [transactions, search, typeFilter, monthFilter],
  );

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, typeFilter, monthFilter]);

  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const transaction of visible) {
      const list = map.get(transaction.date) ?? [];
      list.push(transaction);
      map.set(transaction.date, list);
    }
    return [...map.entries()];
  }, [visible]);

  const totals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let savingsIn = 0;
    let savingsOut = 0;
    for (const transaction of filtered) {
      if (transaction.category === 'savings') {
        if (transaction.type === 'expense') savingsIn += transaction.amount;
        else savingsOut += transaction.amount;
      } else if (transaction.type === 'income') {
        income += transaction.amount;
      } else {
        expenses += transaction.amount;
      }
    }
    return {
      income: round2(income),
      expenses: round2(expenses),
      savings: round2(savingsIn - savingsOut),
    };
  }, [filtered]);

  const hasActiveFilters = search.trim() !== '' || typeFilter !== 'all' || monthFilter !== 'all';
  const hasAnyTransactions = transactions.length > 0;

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setMonthFilter('all');
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const content = exportTransactionsCSV(sortTransactions(transactions));
      const mode = await saveExportFile(
        `compte-clair-operations-${todayISO()}.csv`,
        content,
        'text/csv;charset=utf-8',
      );
      notify(mode === 'shared' ? 'Export prêt à partager' : 'Export CSV téléchargé');
    } catch {
      notify('Impossible de générer l’export.', 'danger');
      sound('warning');
    } finally {
      setExporting(false);
    }
  };

  const openTransaction = (transaction: Transaction) => {
    if (transaction.system || transaction.category === 'savings') return;
    openModal({ type: 'transaction', mode: transaction.type, transaction });
  };

  const openNew = (mode: 'income' | 'expense') => openModal({ type: 'transaction', mode });

  return (
    <div className="transactions-page">
      <motion.section
        className="card tx-toolbar"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="tx-toolbar-top">
          <div className="search-field">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher une opération, une catégorie…"
              aria-label="Rechercher une opération"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
                aria-label="Effacer la recherche"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <div className="tx-toolbar-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExport}
              disabled={!hasAnyTransactions || exporting}
              title="Exporter tout l’historique en CSV"
            >
              <Download size={16} />
              <span className="btn-label-wide">{exporting ? 'Export…' : 'Exporter'}</span>
            </button>
            <button
              type="button"
              className="btn btn-primary tx-add-desktop"
              onClick={() => openNew('expense')}
            >
              <Plus size={17} />
              Nouvelle opération
            </button>
          </div>
        </div>

        <div className="tx-filters">
          <div className="filter-pills" role="group" aria-label="Filtrer par type">
            {TYPE_FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`filter-pill ${typeFilter === item.value ? 'is-active' : ''}`}
                onClick={() => setTypeFilter(item.value)}
                aria-pressed={typeFilter === item.value}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="month-filter">
            <CalendarDays size={16} aria-hidden="true" />
            <select
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
              aria-label="Filtrer par mois"
            >
              <option value="all">Tous les mois</option>
              {monthOptions.map((key) => (
                <option key={key} value={key}>
                  {formatMonthYear(parseISODate(`${key}-01`))}
                </option>
              ))}
            </select>
          </div>
        </div>
      </motion.section>

      <motion.div
        className="tx-summary"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="card summary-pill">
          <span className="summary-icon summary-icon--blue">
            <ArrowDownLeft size={18} />
          </span>
          <div>
            <span>Revenus {hasActiveFilters ? 'de la sélection' : 'enregistrés'}</span>
            <strong>{formatMoney(totals.income, currency)}</strong>
          </div>
        </div>
        <div className="card summary-pill">
          <span className="summary-icon summary-icon--ink">
            <ArrowUpRight size={18} />
          </span>
          <div>
            <span>Dépenses {hasActiveFilters ? 'de la sélection' : 'enregistrées'}</span>
            <strong>{formatMoney(totals.expenses, currency)}</strong>
          </div>
        </div>
        <div className="card summary-pill">
          <span className="summary-icon summary-icon--green">
            <PiggyBank size={18} />
          </span>
          <div>
            <span>Épargne nette {hasActiveFilters ? 'de la sélection' : 'cumulée'}</span>
            <strong
              className={
                totals.savings < -0.004
                  ? 'text-negative'
                  : totals.savings > 0.004
                    ? 'text-positive'
                    : undefined
              }
            >
              {formatSignedValue(totals.savings, currency)}
            </strong>
          </div>
        </div>
      </motion.div>

      <motion.section
        className="card tx-list-card"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="tx-list-head">
          <div>
            <h2>Historique</h2>
            <p>
              {filtered.length === 0
                ? 'Aucune opération à afficher'
                : `${pluralize(filtered.length, 'opération')} ${hasActiveFilters ? 'dans la sélection' : 'enregistrée' + (filtered.length > 1 ? 's' : '')}`}
            </p>
          </div>
          <span className="tx-list-hint">Sélectionnez une ligne pour la modifier</span>
        </div>

        {groups.length > 0 ? (
          <>
            <div className="tx-groups">
              {groups.map(([date, items]) => {
                const dayNet = round2(items.reduce((sum, item) => sum + txDelta(item), 0));
                return (
                  <div className="tx-group" key={date}>
                    <div className="tx-group-head">
                      <span>{relativeDayLabel(date)}</span>
                      {items.length > 1 && (
                        <span className={dayNet < 0 ? 'text-negative' : dayNet > 0 ? 'text-positive' : ''}>
                          {dayNet === 0
                            ? ''
                            : `${dayNet > 0 ? '+' : '−'}${formatMoney(Math.abs(dayNet), currency)}`}
                        </span>
                      )}
                    </div>
                    <div className="tx-group-list">
                      {items.map((transaction) => (
                        <TransactionRow
                          key={transaction.id}
                          transaction={transaction}
                          currency={currency}
                          onOpen={openTransaction}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {filtered.length > visibleCount && (
              <div className="load-more">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                >
                  Afficher plus d’opérations
                </button>
                <span>{filtered.length - visibleCount} restantes</span>
              </div>
            )}
          </>
        ) : hasAnyTransactions ? (
          <EmptyState
            icon={Search}
            title="Aucun résultat"
            text="Essayez un autre mot-clé ou modifiez vos filtres pour retrouver vos opérations."
            action={
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Réinitialiser les filtres
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={Search}
            title="Aucune opération pour le moment"
            text="Ajoutez un revenu ou une dépense pour commencer votre suivi. Tout apparaîtra ici, classé par date."
            action={
              <div className="empty-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openNew('expense')}
                >
                  <Plus size={16} /> Ajouter une dépense
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => openNew('income')}
                >
                  Ajouter un revenu
                </button>
              </div>
            }
          />
        )}
      </motion.section>
    </div>
  );
}

