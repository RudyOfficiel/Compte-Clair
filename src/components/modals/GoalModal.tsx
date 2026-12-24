import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Trash2, TriangleAlert, Wallet } from 'lucide-react';
import type { GoalDraft, GoalIconKey, SavingsGoal } from '../../types';
import { GOAL_COLORS, GOAL_ICONS, getGoalIcon } from '../../data/catalog';
import { useAppStore } from '../../store/useAppStore';
import { useUI } from '../../context/UIContext';
import { useSound } from '../../hooks/useSound';
import { computeBalance } from '../../lib/finance';
import { currencySymbol, formatBalance, formatMoney, parseAmount, round2 } from '../../lib/format';
import { todayISO } from '../../lib/date';
import { hexToRgba } from '../../lib/color';
import { Modal } from '../Modal';

export function GoalModal({ goal, onClose }: { goal?: SavingsGoal; onClose: () => void }) {
  const editing = Boolean(goal);
  const currency = useAppStore((state) => state.settings.currency);
  const openingBalance = useAppStore((state) => state.openingBalance);
  const transactions = useAppStore((state) => state.transactions);
  const addGoal = useAppStore((state) => state.addGoal);
  const updateGoal = useAppStore((state) => state.updateGoal);
  const deleteGoal = useAppStore((state) => state.deleteGoal);
  const { notify, openModal, celebrate } = useUI();
  const sound = useSound();

  const [name, setName] = useState(goal?.name ?? '');
  const [targetText, setTargetText] = useState(goal ? String(goal.target).replace('.', ',') : '');
  const [initialText, setInitialText] = useState('');
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [icon, setIcon] = useState<GoalIconKey>(goal?.icon ?? 'plane');
  const [color, setColor] = useState(goal?.color ?? GOAL_COLORS[0].value);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const currentBalance = useMemo(
    () => computeBalance({ openingBalance, transactions }),
    [openingBalance, transactions],
  );
  const target = parseAmount(targetText);
  const validTarget = Number.isFinite(target) && target > 0;
  const initial = initialText.trim() === '' ? 0 : parseAmount(initialText);
  const initialValid = initialText.trim() === '' || (Number.isFinite(initial) && initial >= 0);
  const safeInitial = initialValid && Number.isFinite(initial) ? round2(initial) : 0;
  const balanceAfter = round2(currentBalance - safeInitial);
  const Icon = getGoalIcon(icon);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validTarget || !initialValid) {
      setError(
        !validTarget
          ? 'Indiquez un montant cible supérieur à 0.'
          : 'Le montant de départ doit être un nombre positif.',
      );
      setShakeKey((key) => key + 1);
      sound('warning');
      return;
    }
    const draft: GoalDraft = {
      name: name.trim() || 'Projet',
      target,
      deadline: deadline || undefined,
      icon,
      color,
    };
    if (goal) {
      updateGoal(goal.id, draft);
      notify('Projet mis à jour');
      onClose();
      return;
    }
    addGoal(draft, safeInitial);
    const created = name.trim() || 'Projet';
    if (safeInitial > 0 && safeInitial >= target) {
      notify(`Projet « ${created} » créé et objectif atteint !`);
      sound('goal');
      celebrate();
    } else if (safeInitial > 0) {
      notify(`Projet « ${created} » créé · ${formatMoney(safeInitial, currency)} épargnés`);
      sound('savings');
    } else {
      notify(`Projet « ${created} » créé`);
      sound('savings');
    }
    onClose();
  };

  const handleDelete = () => {
    if (!goal) return;
    const returned = goal.saved;
    openModal({
      type: 'confirm',
      title: 'Supprimer ce projet ?',
      message:
        returned > 0
          ? `Le projet « ${goal.name} » sera supprimé et ${formatMoney(returned, currency)} seront reversés sur votre compte courant.`
          : `Le projet « ${goal.name} » sera définitivement supprimé.`,
      confirmLabel: 'Supprimer le projet',
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        deleteGoal(goal.id);
        notify(
          returned > 0
            ? `Projet supprimé · ${formatMoney(returned, currency)} reversés sur votre compte`
            : 'Projet supprimé',
          'info',
        );
        sound('delete');
      },
    });
  };

  return (
    <Modal
      title={editing ? 'Modifier le projet' : 'Nouveau projet d’épargne'}
      subtitle={
        editing
          ? 'Ajustez votre objectif. Le montant déjà épargné reste inchangé.'
          : 'Donnez un nom à votre objectif et fixez le montant à atteindre.'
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
              <button type="submit" form="goal-form" className="btn btn-primary">
                Enregistrer
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" form="goal-form" className="btn btn-primary">
              Créer le projet
            </button>
          </>
        )
      }
    >
      <form id="goal-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="goal-form-preview" aria-hidden="true">
          <span
            className="goal-preview-icon"
            style={{ backgroundColor: hexToRgba(color, 0.14), color }}
          >
            <Icon size={24} strokeWidth={2} />
          </span>
          <div>
            <strong>{name.trim() || 'Nom de votre projet'}</strong>
            <span>
              {validTarget ? `Objectif : ${formatMoney(target, currency)}` : 'Définissez votre objectif'}
            </span>
          </div>
        </div>

        <motion.div
          key={shakeKey}
          className="form-stack"
          animate={shakeKey > 0 ? { x: [0, -7, 7, -4, 4, -2, 2, 0] } : { x: 0 }}
          transition={{ duration: 0.38 }}
        >
          <div className="field">
            <label htmlFor="goal-name">Nom du projet</label>
            <input
              id="goal-name"
              data-autofocus
              type="text"
              maxLength={48}
              placeholder="Ex. Voyage au Japon, fonds d’urgence…"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className={`form-grid ${editing ? 'form-grid--single' : ''}`}>
            <div className="field">
              <label htmlFor="goal-target">Montant cible</label>
              <div className="input-affix">
                <input
                  id="goal-target"
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={targetText}
                  onChange={(event) => {
                    setTargetText(event.target.value.replace(/[^\d.,\s]/g, '').slice(0, 14));
                    if (error) setError('');
                  }}
                />
                <span>{currencySymbol(currency)}</span>
              </div>
            </div>
            {!editing && (
              <div className="field">
                <label htmlFor="goal-initial">
                  Déjà épargné <span className="optional">(facultatif)</span>
                </label>
                <div className="input-affix">
                  <input
                    id="goal-initial"
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={initialText}
                    onChange={(event) => {
                      setInitialText(event.target.value.replace(/[^\d.,\s]/g, '').slice(0, 14));
                      if (error) setError('');
                    }}
                  />
                  <span>{currencySymbol(currency)}</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="field">
          <label htmlFor="goal-deadline">
            Date d’échéance <span className="optional">(facultatif)</span>
          </label>
          <input
            id="goal-deadline"
            type="date"
            value={deadline}
            min={todayISO()}
            onChange={(event) => setDeadline(event.target.value)}
          />
        </div>

        <div className="field">
          <span className="field-label">Icône</span>
          <div className="goal-icon-grid" role="group" aria-label="Icône du projet">
            {GOAL_ICONS.map((item) => {
              const ItemIcon = item.icon;
              const selected = icon === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`goal-icon-choice ${selected ? 'is-selected' : ''}`}
                  style={
                    {
                      '--goal-color': color,
                      '--goal-soft': hexToRgba(color, 0.13),
                    } as CSSProperties
                  }
                  onClick={() => setIcon(item.key)}
                  aria-pressed={selected}
                  title={item.label}
                  aria-label={item.label}
                >
                  <ItemIcon size={19} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <span className="field-label">Couleur</span>
          <div className="color-row" role="group" aria-label="Couleur du projet">
            {GOAL_COLORS.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`color-swatch ${color === item.value ? 'is-selected' : ''}`}
                style={{ backgroundColor: item.value }}
                onClick={() => setColor(item.value)}
                aria-label={item.label}
                aria-pressed={color === item.value}
                title={item.label}
              />
            ))}
          </div>
        </div>

        {!editing && safeInitial > 0 && (
          <div className={`balance-preview ${balanceAfter < 0 ? 'is-negative' : ''}`}>
            <div className="balance-preview-row">
              <span>
                <Wallet size={16} />
                Solde du compte après le versement initial
              </span>
              <strong className={balanceAfter < 0 ? 'text-negative' : ''}>
                {formatBalance(balanceAfter, currency)}
              </strong>
            </div>
            {balanceAfter < 0 && (
              <p className="balance-warning">
                <TriangleAlert size={15} />
                Votre solde passera en négatif. C’est autorisé : il s’affichera en rouge.
              </p>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
