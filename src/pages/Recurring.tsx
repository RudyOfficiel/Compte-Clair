import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  CalendarDays,
  Check,
  CreditCard,
  Info,
  Pencil,
  Plus,
  Repeat,
} from 'lucide-react';
import type { RecurringCharge } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useUI } from '../context/UIContext';
import { useSound } from '../hooks/useSound';
import { getCategory, getFrequency } from '../data/catalog';
import {
  getMonthlyRecurringTotal,
  nextRecurringDate,
  sortRecurring,
} from '../lib/finance';
import {
  dueLabel,
  formatDateShort,
  formatDayMonth,
  formatMonthShort,
  parseISODate,
  todayISO,
} from '../lib/date';
import { formatMoney, round2 } from '../lib/format';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyState } from '../components/EmptyState';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Recurring() {
  const recurring = useAppStore((state) => state.recurring);
  const currency = useAppStore((state) => state.settings.currency);
  const payRecurring = useAppStore((state) => state.payRecurring);
  const { openModal, notify } = useUI();
  const sound = useSound();

  const charges = useMemo(() => sortRecurring(recurring), [recurring]);
  const monthlyTotal = useMemo(() => getMonthlyRecurringTotal(recurring), [recurring]);
  const nextCharge = charges[0];
  const monthlyCount = recurring.filter((charge) => charge.frequency === 'monthly').length;

  const kpis = [
    {
      label: 'Total mensuel',
      value: formatMoney(monthlyTotal, currency),
      meta: 'Charges lissées sur 12 mois',
      icon: Repeat,
      tone: 'blue',
    },
    {
      label: 'Prochaine échéance',
      value: nextCharge ? formatDayMonth(nextCharge.nextDate) : 'Aucune',
      meta: nextCharge
        ? `${nextCharge.title} · ${dueLabel(nextCharge.nextDate)}`
        : 'Ajoutez vos charges fixes',
      icon: CalendarDays,
      tone: 'ink',
    },
    {
      label: 'Charges actives',
      value: String(recurring.length),
      meta:
        recurring.length > 0
          ? `Dont ${monthlyCount} mensuelle${monthlyCount > 1 ? 's' : ''}`
          : 'Aucune pour le moment',
      icon: CreditCard,
      tone: 'green',
    },
  ];

  const handlePay = (charge: RecurringCharge) => {
    const following = nextRecurringDate(charge);
    openModal({
      type: 'confirm',
      title: 'Marquer cette charge comme payée ?',
      message: `« ${charge.title} » (${formatMoney(charge.amount, currency)}) sera ajoutée à vos dépenses d’aujourd’hui. La prochaine échéance passera au ${formatDateShort(following)}.`,
      confirmLabel: 'Marquer comme payée',
      cancelLabel: 'Annuler',
      tone: 'primary',
      icon: 'check',
      onConfirm: () => {
        payRecurring(charge.id);
        notify(`${charge.title} ajoutée à vos dépenses`);
        sound('expense');
      },
    });
  };

  return (
    <div className="recurring-page">
      <div className="kpi-row recurring-kpis">
        {kpis.map((kpi, index) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              className="card kpi-card"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: index * 0.05, ease: EASE }}
            >
              <span className={`kpi-icon kpi-icon--${kpi.tone}`}>
                <Icon size={19} />
              </span>
              <div className="kpi-body">
                <span>{kpi.label}</span>
                <strong>{kpi.value}</strong>
                <small>{kpi.meta}</small>
              </div>
            </motion.div>
          );
        })}
      </div>

      <motion.section
        className="card recurring-card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.12, ease: EASE }}
      >
        <div className="card-head">
          <div>
            <h2>Toutes mes charges</h2>
            <p>Anticipez les prélèvements et enregistrez-les en un clic le jour venu.</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openModal({ type: 'recurring' })}
          >
            <Plus size={16} />
            Nouvelle charge
          </button>
        </div>

        {charges.length > 0 ? (
          <div className="charge-list">
            {charges.map((charge, index) => {
              const date = parseISODate(charge.nextDate);
              const late = charge.nextDate < todayISO();
              const frequency = getFrequency(charge.frequency);
              const monthlyEquivalent = round2((charge.amount * frequency.perYear) / 12);
              const meta = getCategory(charge.category);
              return (
                <motion.div
                  key={charge.id}
                  className={`charge-row ${late ? 'is-late' : ''}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.14 + index * 0.04, ease: EASE }}
                >
                  <span className={`due-badge due-badge--lg ${late ? 'is-late' : ''}`}>
                    <strong>{date.getDate()}</strong>
                    <span>{formatMonthShort(date)}</span>
                  </span>
                  <CategoryIcon category={charge.category} size="md" />
                  <div className="charge-main">
                    <strong>{charge.title}</strong>
                    <span>
                      {meta.label} · {frequency.label}
                      {charge.note ? ` · ${charge.note}` : ''}
                    </span>
                  </div>
                  <div className="charge-due">
                    <span className={`due-pill ${late ? 'is-late' : ''}`}>
                      {dueLabel(charge.nextDate)}
                    </span>
                    {charge.frequency !== 'monthly' && (
                      <small>≈ {formatMoney(monthlyEquivalent, currency)} / mois</small>
                    )}
                  </div>
                  <div className="charge-amount">
                    <strong>{formatMoney(charge.amount, currency)}</strong>
                  </div>
                  <div className="charge-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handlePay(charge)}
                    >
                      <Check size={15} />
                      Marquer payé
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--sm"
                      onClick={() => openModal({ type: 'recurring', charge })}
                      aria-label={`Modifier ${charge.title}`}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Repeat}
            title="Aucune charge récurrente"
            text="Ajoutez votre loyer, vos abonnements ou vos assurances. Vous verrez les prochaines échéances et pourrez les enregistrer en un clic."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openModal({ type: 'recurring' })}
              >
                <Plus size={17} /> Ajouter une charge
              </button>
            }
          />
        )}

        <div className="recurring-note">
          <Info size={16} />
          <p>
            Marquer une charge comme payée crée une dépense dans votre historique et avance
            automatiquement sa prochaine date.
          </p>
        </div>
      </motion.section>
    </div>
  );
}
