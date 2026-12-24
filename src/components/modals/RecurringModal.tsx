import { useState, type FormEvent } from 'react';
import { Calendar, Trash2 } from 'lucide-react';
import type { Frequency, RecurringCharge, RecurringDraft } from '../../types';
import { FREQUENCIES, categoriesFor, getCategory, getFrequency } from '../../data/catalog';
import { useAppStore } from '../../store/useAppStore';
import { useUI } from '../../context/UIContext';
import { useSound } from '../../hooks/useSound';
import { currencySymbol, formatMoney, parseAmount, round2 } from '../../lib/format';
import { todayISO } from '../../lib/date';
import { Modal } from '../Modal';

export function RecurringModal({
  charge,
  onClose,
}: {
  charge?: RecurringCharge;
  onClose: () => void;
}) {
  const editing = Boolean(charge);
  const currency = useAppStore((state) => state.settings.currency);
  const addRecurring = useAppStore((state) => state.addRecurring);
  const updateRecurring = useAppStore((state) => state.updateRecurring);
  const deleteRecurring = useAppStore((state) => state.deleteRecurring);
  const { notify, openModal } = useUI();
  const sound = useSound();

  const [title, setTitle] = useState(charge?.title ?? '');
  const [amountText, setAmountText] = useState(
    charge ? String(charge.amount).replace('.', ',') : '',
  );
  const [category, setCategory] = useState(charge?.category ?? 'subscriptions');
  const [frequency, setFrequency] = useState<Frequency>(charge?.frequency ?? 'monthly');
  const [nextDate, setNextDate] = useState(charge?.nextDate ?? todayISO());
  const [note, setNote] = useState(charge?.note ?? '');
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const categories = categoriesFor('expense');
  const amount = parseAmount(amountText);
  const validAmount = Number.isFinite(amount) && amount > 0;
  const perMonth = validAmount
    ? round2((amount * getFrequency(frequency).perYear) / 12)
    : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validAmount || !nextDate) {
      setError(!validAmount ? 'Saisissez un montant supérieur à 0.' : 'Choisissez une date.');
      setShakeKey((key) => key + 1);
      sound('warning');
      return;
    }
    const draft: RecurringDraft = {
      title: title.trim() || getCategory(category).label,
      amount,
      category,
      frequency,
      nextDate,
      note: note.trim() || undefined,
    };
    if (charge) {
      updateRecurring(charge.id, draft);
      notify('Charge récurrente mise à jour');
    } else {
      addRecurring(draft);
      notify('Charge récurrente ajoutée');
    }
    onClose();
  };

  const handleDelete = () => {
    if (!charge) return;
    openModal({
      type: 'confirm',
      title: 'Supprimer cette charge ?',
      message: `« ${charge.title} » ne sera plus suivie. Les opérations déjà payées restent dans votre historique.`,
      confirmLabel: 'Supprimer la charge',
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        deleteRecurring(charge.id);
        notify('Charge récurrente supprimée', 'info');
        sound('delete');
      },
    });
  };

  return (
    <Modal
      title={editing ? 'Modifier la charge' : 'Nouvelle charge récurrente'}
      subtitle="Loyer, abonnement, assurance… suivez les prélèvements qui reviennent."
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
              <button type="submit" form="recurring-form" className="btn btn-primary">
                Enregistrer
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" form="recurring-form" className="btn btn-primary">
              Ajouter la charge
            </button>
          </>
        )
      }
    >
      <form id="recurring-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field field--full">
            <label htmlFor="charge-title">Libellé</label>
            <input
              id="charge-title"
              data-autofocus
              type="text"
              maxLength={60}
              placeholder="Ex. Loyer, Netflix, assurance auto…"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="charge-amount">Montant</label>
            <div className="input-affix">
              <input
                id="charge-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                value={amountText}
                onChange={(event) => {
                  setAmountText(event.target.value.replace(/[^\d.,\s]/g, '').slice(0, 14));
                  if (error) setError('');
                }}
                onFocus={(event) => event.currentTarget.select()}
              />
              <span>{currencySymbol(currency)}</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="charge-category">Catégorie</label>
            <select
              id="charge-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="charge-frequency">Fréquence</label>
            <select
              id="charge-frequency"
              value={frequency}
              onChange={(event) => setFrequency(event.target.value as Frequency)}
            >
              {FREQUENCIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="charge-date">Prochaine échéance</label>
            <input
              id="charge-date"
              type="date"
              value={nextDate}
              onChange={(event) => {
                setNextDate(event.target.value);
                if (error) setError('');
              }}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="charge-note">
            Note <span className="optional">(facultatif)</span>
          </label>
          <input
            id="charge-note"
            type="text"
            maxLength={120}
            placeholder="Ex. Formule standard, prélèvement le 5…"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="balance-preview">
          <div className="balance-preview-row">
            <span>
              <Calendar size={16} />
              Coût moyen mensuel
            </span>
            <strong>{perMonth !== null ? formatMoney(perMonth, currency) : '—'}</strong>
          </div>
          {perMonth !== null && frequency !== 'monthly' && (
            <p className="preview-note">
              Calculé sur 12 mois pour comparer avec vos autres charges mensuelles.
            </p>
          )}
        </div>
        <span key={shakeKey} hidden />
      </form>
    </Modal>
  );
}
