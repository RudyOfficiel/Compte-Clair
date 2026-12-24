import { useMemo, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpFromLine,
  CalendarDays,
  CircleCheck,
  Pencil,
  PiggyBank,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useUI } from '../context/UIContext';
import { getGoalIcon } from '../data/catalog';
import {
  getGoalMonthlySuggestion,
  getGoalPercent,
  getTotalSavings,
  getTotalTarget,
  isGoalComplete,
} from '../lib/finance';
import { goalDeadlineLabel } from '../lib/date';
import { formatMoney, pluralize, round2 } from '../lib/format';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { EmptyState } from '../components/EmptyState';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Goals() {
  const goals = useAppStore((state) => state.goals);
  const currency = useAppStore((state) => state.settings.currency);
  const { openModal } = useUI();

  const totalSaved = useMemo(() => getTotalSavings(goals), [goals]);
  const totalTarget = useMemo(() => getTotalTarget(goals), [goals]);
  const overallPercent = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  const animatedSaved = useAnimatedNumber(totalSaved, 0.9);
  const completedCount = goals.filter((goal) => isGoalComplete(goal)).length;
  const activeCount = goals.length - completedCount;
  const orderedGoals = useMemo(
    () =>
      [...goals].sort(
        (first, second) => Number(isGoalComplete(first)) - Number(isGoalComplete(second)),
      ),
    [goals],
  );

  return (
    <div className="goals-page">
      <motion.section
        className="goals-hero"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE }}
      >
        <div className="hero-orb hero-orb--one" aria-hidden="true" />
        <div className="hero-orb hero-orb--two" aria-hidden="true" />
        <div className="goals-hero-main">
          <span className="hero-eyebrow">
            <PiggyBank size={15} />
            Épargne totale
          </span>
          <div className="goals-hero-amount">{formatMoney(animatedSaved, currency)}</div>
          <p className="goals-hero-sub">
            {goals.length > 0
              ? `sur ${formatMoney(totalTarget, currency)} pour ${pluralize(goals.length, 'projet')}`
              : 'Créez un projet et commencez à mettre de l’argent de côté.'}
          </p>
          <div className="goals-hero-progress">
            <div className="progress progress--light" aria-hidden="true">
              <motion.span
                initial={{ width: 0 }}
                animate={{ width: `${overallPercent}%` }}
                transition={{ duration: 0.95, delay: 0.2, ease: EASE }}
              />
            </div>
            <span>{overallPercent} %</span>
          </div>
        </div>

        <div className="goals-hero-side">
          <button
            type="button"
            className="hero-action hero-action--primary"
            onClick={() => openModal({ type: 'goal' })}
          >
            <span className="hero-action-icon">
              <Plus size={18} />
            </span>
            Nouveau projet
          </button>
          <div className="goals-hero-mini">
            <div>
              <strong>{activeCount}</strong>
              <span>{activeCount > 1 ? 'projets en cours' : 'projet en cours'}</span>
            </div>
            <div>
              <strong>{completedCount}</strong>
              <span>{completedCount > 1 ? 'objectifs atteints' : 'objectif atteint'}</span>
            </div>
          </div>
        </div>
      </motion.section>

      {goals.length === 0 ? (
        <motion.section
          className="card goals-empty"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: EASE }}
        >
          <EmptyState
            icon={PiggyBank}
            title="Donnez vie à votre premier projet"
            text="Un voyage, un nouvel ordinateur ou une réserve de sécurité : créez un projet, versez de l’argent quand vous le souhaitez et suivez votre progression."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openModal({ type: 'goal' })}
              >
                <Plus size={17} /> Créer mon premier projet
              </button>
            }
          />
        </motion.section>
      ) : (
        <div className="goals-grid">
          {orderedGoals.map((goal, index) => {
            const GoalIcon = getGoalIcon(goal.icon);
            const goalPercent = getGoalPercent(goal);
            const complete = isGoalComplete(goal);
            const remaining = Math.max(0, round2(goal.target - goal.saved));
            const suggestion = getGoalMonthlySuggestion(goal);
            return (
              <motion.article
                key={goal.id}
                className={`card goal-card ${complete ? 'is-complete' : ''}`}
                style={
                  {
                    '--goal-color': goal.color,
                    '--goal-soft': `${goal.color}1f`,
                  } as CSSProperties
                }
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.06 + index * 0.05, ease: EASE }}
              >
                <div className="goal-top">
                  <span className="goal-icon">
                    <GoalIcon size={24} strokeWidth={2} />
                  </span>
                  <div className="goal-top-actions">
                    {complete && (
                      <span className="goal-complete-badge">
                        <CircleCheck size={14} />
                        Atteint
                      </span>
                    )}
                    <button
                      type="button"
                      className="icon-btn icon-btn--sm"
                      onClick={() => openModal({ type: 'goal', goal })}
                      aria-label={`Modifier le projet ${goal.name}`}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                </div>

                <h3 className="goal-name">{goal.name}</h3>
                <p className="goal-deadline">
                  <CalendarDays size={14} />
                  {goalDeadlineLabel(goal.deadline)}
                </p>

                <div className="goal-amount-row">
                  <div>
                    <strong>{formatMoney(goal.saved, currency)}</strong>
                    <span>sur {formatMoney(goal.target, currency)}</span>
                  </div>
                  <span className="goal-percent">{goalPercent} %</span>
                </div>

                <div className="progress goal-progress" aria-hidden="true">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${goalPercent}%` }}
                    transition={{ duration: 0.85, delay: 0.16 + index * 0.05, ease: EASE }}
                  />
                </div>

                <p className="goal-suggestion">
                  {complete ? (
                    <>
                      <Sparkles size={14} /> Félicitations, cet objectif est financé !
                    </>
                  ) : suggestion !== null ? (
                    `Environ ${formatMoney(suggestion, currency)} par mois pour être dans les temps.`
                  ) : (
                    `Il reste ${formatMoney(remaining, currency)} pour atteindre cet objectif.`
                  )}
                </p>

                <div className="goal-foot">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      openModal({ type: 'goal-fund', goalId: goal.id, direction: 'withdraw' })
                    }
                    disabled={goal.saved <= 0}
                  >
                    <ArrowUpFromLine size={15} />
                    Retirer
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      openModal({ type: 'goal-fund', goalId: goal.id, direction: 'deposit' })
                    }
                  >
                    <Plus size={15} />
                    Ajouter
                  </button>
                </div>
              </motion.article>
            );
          })}

          <motion.button
            type="button"
            className="goal-add-card"
            onClick={() => openModal({ type: 'goal' })}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06 + orderedGoals.length * 0.05, ease: EASE }}
          >
            <span className="goal-add-icon">
              <Plus size={22} />
            </span>
            <strong>Créer un nouveau projet</strong>
            <span>Un voyage, un achat coup de cœur, une réserve pour l’avenir…</span>
          </motion.button>
        </div>
      )}
    </div>
  );
}
