import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowDownToLine, ArrowUpFromLine, Sparkles, TriangleAlert, Wallet } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useUI } from '../../context/UIContext';
import { useSound } from '../../hooks/useSound';
import {
  computeBalance,
  getGoalPercent,
  isGoalComplete,
} from '../../lib/finance';
import {
  currencySymbol,
  formatBalance,
  formatMoney,
  parseAmount,
  round2,
} from '../../lib/format';
import { hexToRgba } from '../../lib/color';
import { getGoalIcon } from '../../data/catalog';
import { Modal } from '../Modal';

const DEPOSIT_CHIPS = [25, 50, 100, 250];

export function GoalFundModal({
  goalId,
  initialDirection,
  onClose,
}: {
  goalId: string;
  initialDirection: 'deposit' | 'withdraw';
  onClose: () => void;
}) {
  const goals = useAppStore((state) => state.goals);
  const currency = useAppStore((state) => state.settings.currency);
  const openingBalance = useAppStore((state) => state.openingBalance);
  const transactions = useAppStore((state) => state.transactions);
  const depositToGoal = useAppStore((state) => state.depositToGoal);
  const withdrawFromGoal = useAppStore((state) => state.withdrawFromGoal);
  const { notify, celebrate } = useUI();
  const sound = useSound();

  const goal = goals.find((item) => item.id === goalId);
  const [direction, setDirection] = useState<'deposit' | 'withdraw'>(
    initialDirection === 'withdraw' && (goal?.saved ?? 0) > 0 ? 'withdraw' : 'deposit',
  );
  const [amountText, setAmountText] = useState('');
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const currentBalance = useMemo(
    () => computeBalance({ openingBalance, transactions }),
    [openingBalance, transactions],
  );

  if (!goal) return null;

  const GoalIcon = getGoalIcon(goal.icon);
  const amount = parseAmount(amountText);
  const validAmount = Number.isFinite(amount) && amount > 0;
  const safeAmount = validAmount ? amount : 0;
  const accountAfter = round2(
    currentBalance + (direction === 'deposit' ? -safeAmount : safeAmount),
  );
  const savedAfter =
    direction === 'deposit'
      ? round2(goal.saved + safeAmount)
      : round2(Math.max(0, goal.saved - safeAmount));
  const previewPercent = Math.min(100, getGoalPercent({ saved: savedAfter, target: goal.target }));
  const willComplete =
    direction === 'deposit' && validAmount && !isGoalComplete(goal) && savedAfter >= goal.target;
  const negativeAfter = accountAfter < -0.004;

  const depositChips = DEPOSIT_CHIPS.map((value) => ({
    value,
    label: `${value.toLocaleString('fr-FR')} ${currencySymbol(currency)}`,
  }));
  const withdrawValues = [25, 50, 100].filter((value) => value < goal.saved - 0.004);
  if (goal.saved > 0) withdrawValues.push(goal.saved);
  const withdrawChips = withdrawValues.slice(-4).map((value, index, list) => ({
    value,
    label:
      index === list.length - 1 && Math.abs(value - goal.saved) < 0.005
        ? 'Tout retirer'
        : `${value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${currencySymbol(currency)}`,
  }));
  const chips = direction === 'deposit' ? depositChips : withdrawChips;

  const switchDirection = (next: 'deposit' | 'withdraw') => {
    if (next === 'withdraw' && goal.saved <= 0) return;
    setDirection(next);
    setAmountText('');
    setError('');
  };

  const handleAmountChange = (raw: string) => {
    setAmountText(raw.replace(/[^\d.,\s]/g, '').replace(/\s/g, '').slice(0, 14));
    if (error) setError('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validAmount) {
      setError('Saisissez un montant supérieur à 0.');
      setShakeKey((key) => key + 1);
      sound('warning');
      return;
    }
    if (direction === 'withdraw' && amount > goal.saved + 0.004) {
      setError(
        `Vous avez ${formatMoney(goal.saved, currency)} sur ce projet. Choisissez un montant inférieur ou égal.`,
      );
      setShakeKey((key) => key + 1);
      sound('warning');
      return;
    }
    if (direction === 'deposit') {
      const completed = depositToGoal(goal.id, amount);
      if (completed) {
        notify(`Objectif « ${goal.name} » atteint !`);
        sound('goal');
        celebrate();
      } else {
        notify(`${formatMoney(amount, currency)} ajoutés à « ${goal.name} »`);
        sound('savings');
      }
    } else {
      withdrawFromGoal(goal.id, amount);
      notify(`${formatMoney(amount, currency)} retirés de « ${goal.name} »`, 'info');
      sound('income');
    }
    onClose();
  };

  const actionLabel = direction === 'deposit' ? 'Épargner' : 'Retirer';

  return (
    <Modal
      title={
        initialDirection === 'withdraw'
          ? 'Gérer mon épargne'
          : direction === 'deposit'
            ? 'Ajouter à mon épargne'
            : 'Retirer de l’épargne'
      }
      subtitle="Le mouvement est enregistré dans votre historique."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" form="fund-form" className="btn btn-primary">
            {validAmount ? `${actionLabel} ${formatMoney(amount, currency)}` : actionLabel}
          </button>
        </>
      }
    >
      <form id="fund-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="fund-goal">
          <span
            className="goal-preview-icon"
            style={{ backgroundColor: hexToRgba(goal.color, 0.14), color: goal.color }}
          >
            <GoalIcon size={23} strokeWidth={2} />
          </span>
          <div className="fund-goal-text">
            <strong>{goal.name}</strong>
            <span>
              {formatMoney(goal.saved, currency)} épargnés sur {formatMoney(goal.target, currency)}
            </span>
          </div>
          <span className="fund-goal-percent">{getGoalPercent(goal)} %</span>
        </div>

        <div className="type-switch" role="group" aria-label="Type de mouvement">
          <button
            type="button"
            className={`type-option ${direction === 'deposit' ? 'is-active is-income' : ''}`}
            onClick={() => switchDirection('deposit')}
            aria-pressed={direction === 'deposit'}
          >
            <ArrowDownToLine size={17} />
            Ajouter
          </button>
          <button
            type="button"
            className={`type-option ${direction === 'withdraw' ? 'is-active is-withdraw' : ''}`}
            onClick={() => switchDirection('withdraw')}
            disabled={goal.saved <= 0}
            aria-pressed={direction === 'withdraw'}
          >
            <ArrowUpFromLine size={17} />
            Retirer
          </button>
        </div>

        <motion.div
          key={shakeKey}
          className={`amount-field ${error ? 'has-error' : ''}`}
          animate={shakeKey > 0 ? { x: [0, -8, 8, -5, 5, -2, 2, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <label htmlFor="fund-amount" className="sr-only">
            Montant
          </label>
          <input
            id="fund-amount"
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
            aria-describedby={error ? 'fund-error' : undefined}
          />
          <span className="amount-currency">{currencySymbol(currency)}</span>
        </motion.div>
        {error && (
          <p id="fund-error" className="form-error form-error--center" role="alert">
            {error}
          </p>
        )}

        <div className="quick-chips" role="group" aria-label="Montants rapides">
          {chips.map((chip) => (
            <button
              key={`${direction}-${chip.value}`}
              type="button"
              className={`quick-chip ${
                validAmount && Math.abs(amount - chip.value) < 0.005 ? 'is-active' : ''
              }`}
              onClick={() => {
                setAmountText(String(chip.value).replace('.', ','));
                setError('');
              }}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className={`fund-preview ${negativeAfter ? 'is-negative' : ''}`}>
          <div className="fund-preview-row">
            <span>
              <Wallet size={16} />
              Solde du compte après
            </span>
            <strong className={negativeAfter ? 'text-negative' : ''}>
              {formatBalance(accountAfter, currency)}
            </strong>
          </div>
          <div className="fund-preview-row">
            <span>
              <GoalIcon size={16} />
              Épargne du projet après
            </span>
            <strong>
              {formatMoney(savedAfter, currency)}
              <small> / {formatMoney(goal.target, currency)}</small>
            </strong>
          </div>
          <div className="mini-progress" aria-hidden="true">
            <motion.span
              animate={{ width: `${previewPercent}%` }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          {willComplete && (
            <p className="fund-complete">
              <Sparkles size={15} />
              Objectif atteint avec ce versement !
            </p>
          )}
          {negativeAfter && (
            <p className="balance-warning">
              <TriangleAlert size={15} />
              Votre compte passera en négatif. C’est autorisé : le solde s’affichera en rouge.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
