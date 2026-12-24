import type { Transaction } from '../types';
import { getCategory } from '../data/catalog';
import { formatDayMonth } from '../lib/date';
import { formatSignedMoney } from '../lib/format';
import { CategoryIcon } from './CategoryIcon';

export function TransactionRow({
  transaction,
  currency,
  onOpen,
  showDate = false,
  compact = false,
}: {
  transaction: Transaction;
  currency: string;
  onOpen?: (transaction: Transaction) => void;
  showDate?: boolean;
  compact?: boolean;
}) {
  const category = getCategory(transaction.category);
  const isSavings = transaction.category === 'savings';
  const canEdit = Boolean(onOpen) && !transaction.system && !isSavings;
  const amountClass = transaction.type === 'income' ? 'is-income' : 'is-expense';
  const signedAmount = formatSignedMoney(transaction.amount, transaction.type, currency);

  const content = (
    <>
      <CategoryIcon category={transaction.category} size={compact ? 'sm' : 'md'} />
      <span className="tx-main">
        <span className="tx-title-line">
          <span className="tx-title">{transaction.title}</span>
          {isSavings && <span className="tx-chip">Épargne</span>}
        </span>
        <span className="tx-sub">
          {category.label}
          {transaction.note ? ` · ${transaction.note}` : ''}
        </span>
      </span>
      <span className="tx-right">
        <span className={`tx-amount ${amountClass} ${isSavings ? 'is-savings' : ''}`}>
          {signedAmount}
        </span>
        {showDate && <span className="tx-date">{formatDayMonth(transaction.date)}</span>}
      </span>
    </>
  );

  if (canEdit && onOpen) {
    return (
      <button
        type="button"
        className={`tx-row ${compact ? 'tx-row--compact' : ''}`}
        onClick={() => onOpen(transaction)}
        aria-label={`Modifier ${transaction.title}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`tx-row tx-row--static ${compact ? 'tx-row--compact' : ''}`}
      title={isSavings ? 'Gérez ce mouvement depuis vos projets d’épargne' : undefined}
    >
      {content}
    </div>
  );
}
