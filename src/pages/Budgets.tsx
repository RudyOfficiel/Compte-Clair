import { useMemo } from 'react';
import { motion } from 'motion/react';
import { Info, Pencil, Plus, Wallet } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useUI } from '../context/UIContext';
import { getCategory } from '../data/catalog';
import { getBudgetSummary, getSpendingByCategory } from '../lib/finance';
import { formatMonthYear } from '../lib/date';
import { formatMoney, pluralize } from '../lib/format';
import { Donut } from '../components/Charts';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyState } from '../components/EmptyState';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Budgets() {
  const transactions = useAppStore((state) => state.transactions);
  const budgets = useAppStore((state) => state.budgets);
  const currency = useAppStore((state) => state.settings.currency);
  const { openModal } = useUI();

  const summary = useMemo(
    () => getBudgetSummary({ budgets, transactions }),
    [budgets, transactions],
  );
  const spending = useMemo(() => getSpendingByCategory(transactions), [transactions]);
  const monthLabel = formatMonthYear(new Date());
  const barPercent = Math.min(100, Math.max(0, summary.percent));
  const hasBudgets = summary.rows.length > 0;

  return (
    <div className="budgets-page">
      <motion.section
        className="card budget-hero-card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <div className="budget-hero-left">
          <span className="eyebrow-chip">
            <Wallet size={14} />
            {monthLabel}
          </span>
          <h2>Votre budget mensuel</h2>
          <p className="budget-hero-sub">
            {summary.totalLimit > 0
              ? summary.isOver
                ? `Vous avez dépassé votre budget de ${formatMoney(summary.over, currency)} ce mois-ci.`
                : `Il vous reste ${formatMoney(summary.remaining, currency)} pour finir le mois sereinement.`
              : 'Définissez des plafonds par catégorie pour piloter vos dépenses au quotidien.'}
          </p>
          <div className="budget-hero-numbers">
            <div>
              <span>Dépensé</span>
              <strong>{formatMoney(summary.totalSpent, currency)}</strong>
            </div>
            <div>
              <span>Budget total</span>
              <strong>{formatMoney(summary.totalLimit, currency)}</strong>
            </div>
            <div>
              <span>{summary.isOver ? 'Dépassement' : 'Disponible'}</span>
              <strong
                className={
                  summary.isOver
                    ? 'text-negative'
                    : summary.totalLimit > 0
                      ? 'text-positive'
                      : ''
                }
              >
                {formatMoney(summary.isOver ? summary.over : summary.remaining, currency)}
              </strong>
            </div>
          </div>
          <div
            className={`progress progress--lg ${summary.isOver ? 'is-over' : ''}`}
            aria-label={`${summary.percent} % du budget utilisé`}
          >
            <motion.span
              initial={{ width: 0 }}
              animate={{ width: `${barPercent}%` }}
              transition={{ duration: 0.95, delay: 0.15, ease: EASE }}
            />
          </div>
        </div>

        <div className="budget-hero-right">
          <Donut value={summary.totalSpent} limit={summary.totalLimit} size={172} />
          <span>
            {hasBudgets
              ? `${pluralize(summary.rows.length, 'catégorie')} suivie${summary.rows.length > 1 ? 's' : ''}`
              : 'Aucun plafond défini'}
          </span>
        </div>
      </motion.section>

      <motion.section
        className="card budget-list-card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
      >
        <div className="card-head budget-list-head">
          <div>
            <h2>Budgets par catégorie</h2>
            <p>Suivez vos plafonds et repérez les dépassements en un coup d’œil.</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openModal({ type: 'budget' })}
          >
            <Plus size={16} />
            Nouveau budget
          </button>
        </div>

        {hasBudgets ? (
          <div className="budget-rows">
            {summary.rows.map((row, index) => {
              const meta = getCategory(row.budget.category);
              const count = spending.get(row.budget.category)?.count ?? 0;
              return (
                <motion.button
                  key={row.budget.id}
                  type="button"
                  className={`budget-row ${row.isOver ? 'is-over' : ''}`}
                  onClick={() => openModal({ type: 'budget', budget: row.budget })}
                  aria-label={`Modifier le budget ${meta.label}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1 + index * 0.035, ease: EASE }}
                >
                  <CategoryIcon category={row.budget.category} size="md" />
                  <span className="budget-row-main">
                    <span className="budget-row-head">
                      <span className="budget-row-name">{meta.label}</span>
                      <span className="budget-row-values">
                        <strong className={row.isOver ? 'text-negative' : ''}>
                          {formatMoney(row.spent, currency)}
                        </strong>{' '}
                        sur {formatMoney(row.budget.limit, currency)}
                      </span>
                    </span>
                    <span className={`progress progress--row ${row.isOver ? 'is-over' : ''}`}>
                      <motion.span
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, row.percent)}%` }}
                        transition={{ duration: 0.8, delay: 0.15 + index * 0.04, ease: EASE }}
                      />
                    </span>
                    <span className="budget-row-foot">
                      <span>{pluralize(count, 'opération')} ce mois-ci</span>
                      <span className={row.isOver ? 'text-negative' : ''}>
                        {row.isOver
                          ? `Dépassé de ${formatMoney(row.over, currency)}`
                          : `${formatMoney(row.remaining, currency)} restants`}
                      </span>
                    </span>
                  </span>
                  <span
                    className={`budget-percent ${
                      row.isOver ? 'is-over' : row.percent >= 90 ? 'is-warn' : ''
                    }`}
                  >
                    {row.percent}%
                  </span>
                  <span className="budget-edit-icon" aria-hidden="true">
                    <Pencil size={16} />
                  </span>
                </motion.button>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Wallet}
            title="Aucun budget défini"
            text="Choisissez une catégorie et un plafond mensuel. Vous verrez ici vos dépenses, le reste disponible et les éventuels dépassements."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openModal({ type: 'budget' })}
              >
                <Plus size={17} /> Créer un budget
              </button>
            }
          />
        )}

        {hasBudgets && summary.unbudgetedSpent > 0 && (
          <div className="unbudgeted-note">
            <span className="unbudgeted-icon">
              <Info size={16} />
            </span>
            <p>
              <strong>{formatMoney(summary.unbudgetedSpent, currency)}</strong> de dépenses ce
              mois-ci ne sont pas couvertes par un budget.
            </p>
          </div>
        )}
      </motion.section>
    </div>
  );
}
