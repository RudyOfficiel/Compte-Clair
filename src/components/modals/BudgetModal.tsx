import { useMemo, useState, type FormEvent } from 'react';
import { CircleCheck, Trash2, TriangleAlert, Wallet } from 'lucide-react';
import type { Budget } from '../../types';
import { categoriesFor, getCategory } from '../../data/catalog';
import { useAppStore } from '../../store/useAppStore';
import { useUI } from '../../context/UIContext';
import { useSound } from '../../hooks/useSound';
import { getSpendingByCategory } from '../../lib/finance';
import { currencySymbol, formatMoney, parseAmount, round2 } from '../../lib/format';
import { Modal } from '../Modal';
import { CategoryIcon } from '../CategoryIcon';

export function BudgetModal({ budget, onClose }: { budget?: Budget; onClose: () => void }) {
  const editing = Boolean(budget);
  const currency = useAppStore((state) => state.settings.currency);
  const transactions = useAppStore((state) => state.transactions);
  const budgets = useAppStore((state) => state.budgets);
  const upsertBudget = useAppStore((state) => state.upsertBudget);
  const deleteBudget = useAppStore((state) => state.deleteBudget);
  const { notify, openModal } = useUI();
  const sound = useSound();

  const expenseCategories = useMemo(() => categoriesFor('expense'), []);
  const available = expenseCategories.filter(
    (category) => !budgets.some((item) => item.category === category.id),
  );
  const spending = useMemo(() => getSpendingByCategory(transactions), [transactions]);

  const [categoryId, setCategoryId] = useState(budget?.category ?? available[0]?.id ?? '');
  const [limitText, setLimitText] = useState(budget ? String(budget.limit).replace('.', ',') : '');
  const [error, setError] = useState('');

  const limit = parseAmount(limitText);
  const validLimit = Number.isFinite(limit) && limit > 0;
  const spent = categoryId ? (spending.get(categoryId)?.total ?? 0) : 0;
  const count = categoryId ? (spending.get(categoryId)?.count ?? 0) : 0;
  const remaining = validLimit ? round2(limit - spent) : null;

  if (!editing && available.length === 0) {
    return (
      <Modal
        title="Nouveau budget"
        subtitle="Un plafond par catégorie de dépense."
        onClose={onClose}
        size="sm"
        footer={
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Fermer
          </button>
        }
      >
        <div className="budget-complete">
          <span className="confirm-icon confirm-icon--success">
            <CircleCheck size={24} />
          </span>
          <h3>Toutes les catégories sont budgétées</h3>
          <p>Vous pouvez modifier un plafond existant à tout moment depuis la liste des budgets.</p>
        </div>
      </Modal>
    );
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validLimit || !categoryId) {
      setError('Indiquez un plafond mensuel supérieur à 0.');
      sound('warning');
      return;
    }
    upsertBudget(categoryId, limit);
    notify(editing ? 'Budget mis à jour' : 'Budget ajouté');
    onClose();
  };

  const handleDelete = () => {
    if (!budget) return;
    openModal({
      type: 'confirm',
      title: 'Supprimer ce budget ?',
      message: `Le plafond pour « ${getCategory(budget.category).label} » sera retiré. Vos opérations restent dans l’historique.`,
      confirmLabel: 'Supprimer le budget',
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        deleteBudget(budget.id);
        notify('Budget supprimé', 'info');
        sound('delete');
      },
    });
  };

  return (
    <Modal
      title={editing ? 'Modifier le budget' : 'Nouveau budget'}
      subtitle={
        editing
          ? 'Ajustez votre plafond mensuel pour cette catégorie.'
          : 'Choisissez une catégorie et fixez votre plafond mensuel.'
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
              <button type="submit" form="budget-form" className="btn btn-primary">
                Enregistrer
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" form="budget-form" className="btn btn-primary">
              Définir le budget
            </button>
          </>
        )
      }
    >
      <form id="budget-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {editing ? (
          <div className="budget-category-fixed">
            <CategoryIcon category={categoryId} size="md" />
            <div>
              <span>Catégorie</span>
              <strong>{getCategory(categoryId).label}</strong>
            </div>
          </div>
        ) : (
          <div className="field">
            <label htmlFor="budget-category">Catégorie</label>
            <select
              id="budget-category"
              data-autofocus
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                if (error) setError('');
              }}
            >
              {available.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="field">
          <label htmlFor="budget-limit">Plafond mensuel</label>
          <div className="input-affix">
            <input
              id="budget-limit"
              data-autofocus={editing ? true : undefined}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={limitText}
              onChange={(event) => {
                setLimitText(event.target.value.replace(/[^\d.,\s]/g, '').slice(0, 14));
                if (error) setError('');
              }}
              onFocus={(event) => event.currentTarget.select()}
            />
            <span>{currencySymbol(currency)}</span>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className={`balance-preview ${remaining !== null && remaining < 0 ? 'is-negative' : ''}`}>
          <div className="balance-preview-row">
            <span>
              <Wallet size={16} />
              Déjà dépensé ce mois-ci
            </span>
            <strong>
              {formatMoney(spent, currency)}
              <small className="preview-count"> · {count} opération{count > 1 ? 's' : ''}</small>
            </strong>
          </div>
          {validLimit && remaining !== null && (
            <>
              <div className="budget-preview-divider" />
              <div className="balance-preview-row">
                <span>{remaining >= 0 ? 'Reste disponible' : 'Dépassement'}</span>
                <strong className={remaining < 0 ? 'text-negative' : 'text-positive'}>
                  {formatMoney(Math.abs(remaining), currency)}
                </strong>
              </div>
              {remaining < 0 && (
                <p className="balance-warning">
                  <TriangleAlert size={15} />
                  Avec ce plafond, le budget serait dépassé de {formatMoney(Math.abs(remaining), currency)}.
                </p>
              )}
            </>
          )}
        </div>
      </form>
    </Modal>
  );
}
