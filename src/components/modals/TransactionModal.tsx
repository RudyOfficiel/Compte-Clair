import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowDownLeft, ArrowUpRight, Trash2, TriangleAlert, Wallet } from 'lucide-react';
import type { Transaction, TransactionDraft, TxType } from '../../types';
import { categoriesFor, getCategory } from '../../data/catalog';
import { useAppStore } from '../../store/useAppStore';
import { useUI } from '../../context/UIContext';
import { useSound } from '../../hooks/useSound';
import { balanceAfterDraft, computeBalance } from '../../lib/finance';
import { currencySymbol, formatBalance, formatSignedMoney, parseAmount } from '../../lib/format';
import { todayISO } from '../../lib/date';
import { hexToRgba } from '../../lib/color';
import { Modal } from '../Modal';
import { CategoryIcon } from '../CategoryIcon';

export function TransactionModal({
  mode,
  transaction,
  onClose,
}: {
  mode: 'income' | 'expense';
  transaction?: Transaction;
  onClose: () => void;
}) {
  const editing = Boolean(transaction);
  const currency = useAppStore((state) => state.settings.currency);
  const openingBalance = useAppStore((state) => state.openingBalance);
  const transactions = useAppStore((state) => state.transactions);
  const addTransaction = useAppStore((state) => state.addTransaction);
  const updateTransaction = useAppStore((state) => state.updateTransaction);
  const deleteTransaction = useAppStore((state) => state.deleteTransaction);
  const { notify, openModal } = useUI();
  const sound = useSound();

  const [type, setType] = useState<TxType>(transaction?.type ?? mode);
  const [amountText, setAmountText] = useState(
    transaction ? String(transaction.amount).replace('.', ',') : '',
  );
  const [title, setTitle] = useState(transaction?.title ?? '');
  const [category, setCategory] = useState(
    transaction?.category ?? (mode === 'income' ? 'salary' : 'groceries'),
  );
  const [date, setDate] = useState(transaction?.date ?? todayISO());
  const [note, setNote] = useState(transaction?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const snapshot = useMemo(
    () => ({ openingBalance, transactions }),
    [openingBalance, transactions],
  );
  const currentBalance = useMemo(() => computeBalance(snapshot), [snapshot]);
  const amount = parseAmount(amountText);
  const validAmount = Number.isFinite(amount) && amount > 0;
  const balanceAfter = validAmount
    ? balanceAfterDraft(snapshot, { type, amount }, transaction?.id)
    : currentBalance;
  const negativeAfter = balanceAfter < -0.004;
  const categories = categoriesFor(type);

  const switchType = (next: TxType) => {
    if (next === type || editing) return;
    setType(next);
    const list = categoriesFor(next);
    if (!list.some((item) => item.id === category)) {
      setCategory(list[0]?.id ?? (next === 'income' ? 'salary' : 'groceries'));
    }
    if (error) setError(null);
  };

  const handleAmountChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d.,\s]/g, '').replace(/\s/g, '').slice(0, 14);
    setAmountText(cleaned);
    if (error) setError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validAmount) {
      setError('Saisissez un montant supérieur à 0.');
      setShakeKey((key) => key + 1);
      sound('warning');
      return;
    }
    const payload: TransactionDraft = {
      type,
      amount,
      title: title.trim() || getCategory(category).label,
      category,
      date: date || todayISO(),
      note: note.trim() || undefined,
    };
    const crossing = negativeAfter && currentBalance >= -0.004;

    if (transaction) {
      updateTransaction(transaction.id, payload);
      notify('Opération modifiée');
    } else {
      addTransaction(payload);
      notify(
        crossing
          ? 'Opération ajoutée · votre solde est négatif'
          : type === 'income'
            ? 'Revenu ajouté à votre historique'
            : 'Dépense ajoutée à votre historique',
        crossing ? 'warning' : 'success',
      );
    }
    if (crossing) sound('warning');
    else sound(type === 'income' ? 'income' : 'expense');
    onClose();
  };

  const handleDelete = () => {
    if (!transaction) return;
    openModal({
      type: 'confirm',
      title: 'Supprimer cette opération ?',
      message: `« ${transaction.title} » (${formatSignedMoney(transaction.amount, transaction.type, currency)}) sera retirée de votre historique. Le solde sera recalculé.`,
      confirmLabel: 'Supprimer',
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        deleteTransaction(transaction.id);
        notify('Opération supprimée', 'info');
        sound('delete');
      },
    });
  };

  const modalTitle = editing
    ? 'Modifier l’opération'
    : type === 'income'
      ? 'Ajouter un revenu'
      : 'Ajouter une dépense';
  const submitLabel = editing
    ? 'Enregistrer'
    : type === 'income'
      ? 'Ajouter le revenu'
      : 'Ajouter la dépense';

  return (
    <Modal
      title={modalTitle}
      subtitle={
        editing
          ? 'Ajustez les informations puis enregistrez.'
          : type === 'income'
            ? 'Enregistrez de l’argent qui arrive sur votre compte.'
            : 'Enregistrez une sortie d’argent de votre compte.'
      }
      onClose={onClose}
      footer={
        editing ? (
          <div className="modal-footer-split">
            <button type="button" className="btn btn-ghost-danger" onClick={handleDelete}>
              <Trash2 size={16} />
              Supprimer
            </button>
            <div className="modal-footer-actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Annuler
              </button>
              <button type="submit" form="tx-form" className="btn btn-primary">
                {submitLabel}
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" form="tx-form" className="btn btn-primary">
              {submitLabel}
            </button>
          </>
        )
      }
    >
      <form id="tx-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {!editing && (
          <div className="type-switch" role="group" aria-label="Type d’opération">
            <button
              type="button"
              className={`type-option ${type === 'expense' ? 'is-active is-expense' : ''}`}
              onClick={() => switchType('expense')}
              aria-pressed={type === 'expense'}
            >
              <ArrowUpRight size={17} />
              Dépense
            </button>
            <button
              type="button"
              className={`type-option ${type === 'income' ? 'is-active is-income' : ''}`}
              onClick={() => switchType('income')}
              aria-pressed={type === 'income'}
            >
              <ArrowDownLeft size={17} />
              Revenu
            </button>
          </div>
        )}

        <motion.div
          key={shakeKey}
          className={`amount-field ${error ? 'has-error' : ''}`}
          animate={shakeKey > 0 ? { x: [0, -8, 8, -5, 5, -2, 2, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <label htmlFor="tx-amount" className="sr-only">
            Montant
          </label>
          <input
            id="tx-amount"
            data-autofocus
            className="amount-input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={amountText}
            onChange={(event) => handleAmountChange(event.target.value)}
            onFocus={(event) => event.currentTarget.select()}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'tx-error' : undefined}
          />
          <span className="amount-currency">{currencySymbol(currency)}</span>
        </motion.div>
        {error && (
          <p id="tx-error" className="form-error form-error--center" role="alert">
            {error}
          </p>
        )}

        <div className="form-grid">
          <div className="field field--full">
            <label htmlFor="tx-title">Libellé</label>
            <input
              id="tx-title"
              type="text"
              maxLength={80}
              placeholder={
                type === 'income' ? 'Ex. Prime, remboursement…' : 'Ex. Courses, restaurant…'
              }
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="tx-date">Date</label>
            <input
              id="tx-date"
              type="date"
              value={date}
              max={todayISO()}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="tx-note">
              Note <span className="optional">(facultatif)</span>
            </label>
            <input
              id="tx-note"
              type="text"
              maxLength={120}
              placeholder="Un détail en plus…"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <span className="field-label">Catégorie</span>
          <div className="cat-grid" role="group" aria-label="Catégorie">
            {categories.map((item) => {
              const selected = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`cat-choice ${selected ? 'is-selected' : ''}`}
                  style={
                    {
                      '--cat-color': item.color,
                      '--cat-soft': hexToRgba(item.color, 0.13),
                    } as CSSProperties
                  }
                  onClick={() => setCategory(item.id)}
                  aria-pressed={selected}
                >
                  <CategoryIcon category={item.id} size="xs" plain />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={`balance-preview ${negativeAfter ? 'is-negative' : ''}`}>
          <div className="balance-preview-row">
            <span>
              <Wallet size={16} />
              Solde après cette opération
            </span>
            <strong className={negativeAfter ? 'text-negative' : ''}>
              {formatBalance(balanceAfter, currency)}
            </strong>
          </div>
          {negativeAfter && (
            <p className="balance-warning">
              <TriangleAlert size={15} />
              Votre solde sera négatif. C’est autorisé : il s’affichera en rouge.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
