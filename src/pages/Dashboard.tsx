import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Eye,
  EyeOff,
  PiggyBank,
  TriangleAlert,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useUI } from '../context/UIContext';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { getCategory, getGoalIcon } from '../data/catalog';
import {
  computeBalance,
  getBalanceChange,
  getBalanceSeries,
  getBudgetSummary,
  getGoalPercent,
  getMonthlyFlows,
  getMonthlyRecurringTotal,
  getMonthStats,
  getTotalSavings,
  getTotalTarget,
  getUpcomingCharges,
  isGoalComplete,
  sortTransactions,
} from '../lib/finance';
import {
  dueLabel,
  formatMonthShort,
  formatMonthYear,
  parseISODate,
  todayISO,
} from '../lib/date';
import {
  formatBalance,
  formatMoney,
  formatSignedValue,
  greeting,
  percent,
  pluralize,
  round2,
} from '../lib/format';
import { Donut, FlowBars, Sparkline } from '../components/Charts';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyState } from '../components/EmptyState';
import { TransactionRow } from '../components/TransactionRow';

type Period = 7 | 30 | 90;
const PERIOD_LABEL: Record<Period, string> = { 7: '7 jours', 30: '30 jours', 90: '3 mois' };
const PERIOD_SHORT: Record<Period, string> = { 7: '7 J', 30: '30 J', 90: '3 M' };
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Dashboard() {
  const transactions = useAppStore((state) => state.transactions);
  const openingBalance = useAppStore((state) => state.openingBalance);
  const goals = useAppStore((state) => state.goals);
  const budgets = useAppStore((state) => state.budgets);
  const recurring = useAppStore((state) => state.recurring);
  const name = useAppStore((state) => state.settings.name);
  const currency = useAppStore((state) => state.settings.currency);
  const { setPage, openModal } = useUI();

  const [hidden, setHidden] = useState(false);
  const [period, setPeriod] = useState<Period>(30);

  const balance = useMemo(
    () => computeBalance({ openingBalance, transactions }),
    [openingBalance, transactions],
  );
  const negative = balance < -0.004;
  const animatedBalance = useAnimatedNumber(balance, 0.9);
  const stats = useMemo(() => getMonthStats(transactions), [transactions]);
  const series = useMemo(
    () => getBalanceSeries(transactions, openingBalance, period),
    [transactions, openingBalance, period],
  );
  const change = useMemo(
    () => getBalanceChange(transactions, openingBalance, period),
    [transactions, openingBalance, period],
  );
  const flows = useMemo(() => getMonthlyFlows(transactions, 6), [transactions]);
  const recent = useMemo(() => sortTransactions(transactions).slice(0, 5), [transactions]);
  const totalSavings = useMemo(() => getTotalSavings(goals), [goals]);
  const totalTarget = useMemo(() => getTotalTarget(goals), [goals]);
  const animatedSavings = useAnimatedNumber(totalSavings, 0.9);
  const savingsPercent = percent(totalSavings, totalTarget);
  const budgetSummary = useMemo(
    () => getBudgetSummary({ budgets, transactions }),
    [budgets, transactions],
  );
  const upcoming = useMemo(() => getUpcomingCharges(recurring, 3), [recurring]);

  const firstName = name.trim().split(/\s+/)[0] || 'à vous';
  const activeGoals = goals.filter((goal) => !isGoalComplete(goal)).length;
  const flowsIncome = round2(flows.reduce((sum, flow) => sum + flow.income, 0));
  const flowsExpense = round2(flows.reduce((sum, flow) => sum + flow.expense, 0));
  const averageNet = round2((flowsIncome - flowsExpense) / Math.max(1, flows.length));
  const changeLabel =
    change.change === 0
      ? 'Stable'
      : `${change.change > 0 ? '+' : '−'}${formatMoney(Math.abs(change.change), currency)}`;

  const handleSaveAction = () => {
    const target = goals.find((goal) => !isGoalComplete(goal)) ?? goals[0];
    if (target) {
      openModal({ type: 'goal-fund', goalId: target.id, direction: 'deposit' });
    } else {
      openModal({ type: 'goal' });
    }
  };

  const savingsMeta =
    stats.savingsDeposits > 0 && stats.savingsWithdrawals > 0
      ? `${formatMoney(stats.savingsDeposits, currency)} versés · ${formatMoney(stats.savingsWithdrawals, currency)} retirés`
      : stats.savingsDeposits > 0
        ? `${formatMoney(stats.savingsDeposits, currency)} versés ce mois-ci`
        : stats.savingsWithdrawals > 0
          ? `${formatMoney(stats.savingsWithdrawals, currency)} retirés ce mois-ci`
          : 'Aucun versement ce mois-ci';

  const kpis = [
    {
      label: 'Revenus du mois',
      value: formatMoney(stats.income, currency),
      meta: `${pluralize(stats.incomeCount, 'opération')} ce mois-ci`,
      icon: ArrowDownLeft,
      tone: 'blue',
      valueClass: '',
    },
    {
      label: 'Dépenses du mois',
      value: formatMoney(stats.expenses, currency),
      meta: `${pluralize(stats.expenseCount, 'opération')} ce mois-ci`,
      icon: ArrowUpRight,
      tone: 'ink',
      valueClass: '',
    },
    {
      label: 'Épargne du mois',
      value: formatSignedValue(stats.savings, currency),
      meta: savingsMeta,
      icon: PiggyBank,
      tone: 'green',
      valueClass: stats.savings < -0.004 ? 'text-negative' : stats.savings > 0.004 ? 'text-positive' : '',
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="dash-top">
        <motion.section
          className={`hero-card ${negative ? 'is-negative' : ''}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <div className="hero-orb hero-orb--one" aria-hidden="true" />
          <div className="hero-orb hero-orb--two" aria-hidden="true" />
          <div className="hero-main">
            <div className="hero-info">
              <p className="hero-greeting">
                {greeting()}, {firstName}
              </p>
              <span className="hero-eyebrow">
                <i className="pulse-dot" aria-hidden="true" />
                Solde disponible · Compte courant
              </span>
              <div className="hero-amount-row">
                <span className={`hero-amount ${negative ? 'is-negative' : ''}`}>
                  {hidden ? '••••••' : formatBalance(animatedBalance, currency)}
                </span>
                <button
                  type="button"
                  className="hero-eye"
                  onClick={() => setHidden((value) => !value)}
                  aria-label={hidden ? 'Afficher le solde' : 'Masquer le solde'}
                >
                  {hidden ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              <div className="hero-meta">
                {negative && (
                  <span className="hero-badge hero-badge--danger">
                    <TriangleAlert size={13} />
                    Découvert
                  </span>
                )}
                <span className={`hero-delta ${change.change < 0 ? 'is-down' : 'is-up'}`}>
                  {change.change < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                  {changeLabel}
                  <small>sur {PERIOD_LABEL[period]}</small>
                </span>
              </div>
            </div>

            <div className="hero-chart-block">
              <div className="hero-chart-top">
                <span>Évolution du solde</span>
                <div className="hero-periods" role="group" aria-label="Période du graphique">
                  {([7, 30, 90] as Period[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={period === item ? 'is-active' : ''}
                      onClick={() => setPeriod(item)}
                      aria-pressed={period === item}
                    >
                      {PERIOD_SHORT[item]}
                    </button>
                  ))}
                </div>
              </div>
              <Sparkline points={series} negative={negative} currency={currency} />
            </div>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="hero-action hero-action--primary"
              onClick={() => openModal({ type: 'transaction', mode: 'income' })}
            >
              <span className="hero-action-icon">
                <ArrowDownLeft size={18} />
              </span>
              Ajouter de l’argent
            </button>
            <button
              type="button"
              className="hero-action hero-action--glass"
              onClick={() => openModal({ type: 'transaction', mode: 'expense' })}
            >
              <span className="hero-action-icon">
                <ArrowUpRight size={18} />
              </span>
              Retirer
            </button>
            <button type="button" className="hero-action hero-action--glass" onClick={handleSaveAction}>
              <span className="hero-action-icon">
                <PiggyBank size={18} />
              </span>
              Épargner
            </button>
          </div>
        </motion.section>

        <motion.aside
          className="card savings-mini"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.07, ease: EASE }}
        >
          <div className="card-head">
            <div className="card-title-group">
              <span className="mini-card-icon">
                <PiggyBank size={18} />
              </span>
              <div>
                <h2>Épargne totale</h2>
                <p>{pluralize(activeGoals, 'projet actif', 'projets actifs')}</p>
              </div>
            </div>
            <button type="button" className="link-btn" onClick={() => setPage('goals')}>
              Voir tout
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="savings-mini-amount">{formatMoney(animatedSavings, currency)}</div>
          <div className="savings-mini-progress">
            <div className="progress" aria-hidden="true">
              <motion.span
                initial={{ width: 0 }}
                animate={{ width: `${savingsPercent}%` }}
                transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
              />
            </div>
            <span>
              {savingsPercent} % de votre objectif global de {formatMoney(totalTarget, currency)}
            </span>
          </div>

          {goals.length > 0 ? (
            <div className="savings-mini-list">
              {goals.slice(0, 3).map((goal) => {
                const GoalIcon = getGoalIcon(goal.icon);
                const goalPercent = getGoalPercent(goal);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    className="savings-mini-item"
                    onClick={() => setPage('goals')}
                  >
                    <span
                      className="goal-mini-icon"
                      style={{ backgroundColor: `${goal.color}1f`, color: goal.color }}
                    >
                      <GoalIcon size={16} />
                    </span>
                    <span className="savings-mini-item-text">
                      <strong>{goal.name}</strong>
                      <small>
                        {formatMoney(goal.saved, currency)} sur {formatMoney(goal.target, currency)}
                      </small>
                    </span>
                    <span className="savings-mini-percent">{goalPercent} %</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="savings-mini-empty">
              <p>Mettez de l’argent de côté pour vos projets.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openModal({ type: 'goal' })}
              >
                <PlusIcon /> Créer un projet
              </button>
            </div>
          )}
        </motion.aside>
      </div>

      <div className="kpi-row">
        {kpis.map((kpi, index) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              className="card kpi-card"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 + index * 0.05, ease: EASE }}
            >
              <span className={`kpi-icon kpi-icon--${kpi.tone}`}>
                <Icon size={19} />
              </span>
              <div className="kpi-body">
                <span>{kpi.label}</span>
                <strong className={kpi.valueClass || undefined}>{kpi.value}</strong>
                <small>{kpi.meta}</small>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="dash-mid">
        <motion.section
          className="card chart-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16, ease: EASE }}
        >
          <div className="card-head">
            <div>
              <h2>Flux des six derniers mois</h2>
              <p>Revenus et dépenses, hors mouvements d’épargne</p>
            </div>
            <div className="chart-legend">
              <span>
                <i className="dot dot--income" /> Revenus
              </span>
              <span>
                <i className="dot dot--expense" /> Dépenses
              </span>
            </div>
          </div>
          <FlowBars data={flows} currency={currency} />
          <div className="flow-summary">
            <div>
              <span>Total revenus</span>
              <strong>{formatMoney(flowsIncome, currency)}</strong>
            </div>
            <div>
              <span>Total dépenses</span>
              <strong>{formatMoney(flowsExpense, currency)}</strong>
            </div>
            <div>
              <span>Solde moyen mensuel</span>
              <strong className={averageNet < 0 ? 'text-negative' : 'text-positive'}>
                {averageNet < 0 ? formatBalance(averageNet, currency) : `+${formatMoney(averageNet, currency)}`}
              </strong>
            </div>
          </div>
        </motion.section>

        <motion.section
          className="card budget-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease: EASE }}
        >
          <div className="card-head">
            <div>
              <h2>Budget du mois</h2>
              <p>{formatMonthYear(new Date())}</p>
            </div>
            <button type="button" className="link-btn" onClick={() => setPage('budgets')}>
              Gérer
              <ArrowRight size={15} />
            </button>
          </div>

          {budgetSummary.totalLimit > 0 ? (
            <>
              <div className="budget-overview">
                <Donut value={budgetSummary.totalSpent} limit={budgetSummary.totalLimit} size={142} />
                <div className="budget-overview-text">
                  <span className="budget-amount">{formatMoney(budgetSummary.totalSpent, currency)}</span>
                  <small>dépensés sur {formatMoney(budgetSummary.totalLimit, currency)}</small>
                  <span className={`budget-status ${budgetSummary.isOver ? 'is-over' : ''}`}>
                    {budgetSummary.isOver
                      ? `Dépassement de ${formatMoney(budgetSummary.over, currency)}`
                      : `Il vous reste ${formatMoney(budgetSummary.remaining, currency)}`}
                  </span>
                </div>
              </div>

              <div className="mini-budget-list">
                {budgetSummary.rows.slice(0, 3).map((row, index) => (
                  <div className="mini-budget-row" key={row.budget.id}>
                    <div className="mini-budget-head">
                      <span className="mini-budget-name">
                        <CategoryIcon category={row.budget.category} size="xs" />
                        {getCategory(row.budget.category).label}
                      </span>
                      <span className="mini-budget-values">
                        <strong className={row.isOver ? 'text-negative' : ''}>
                          {formatMoney(row.spent, currency)}
                        </strong>{' '}
                        / {formatMoney(row.budget.limit, currency)}
                      </span>
                    </div>
                    <div className={`progress progress--sm ${row.isOver ? 'is-over' : ''}`} aria-hidden="true">
                      <motion.span
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, row.percent)}%` }}
                        transition={{ duration: 0.75, delay: 0.25 + index * 0.08, ease: EASE }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              compact
              icon={Wallet}
              title="Aucun budget défini"
              text="Fixez des plafonds par catégorie pour suivre vos dépenses."
              action={
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setPage('budgets')}>
                  Créer un budget
                </button>
              }
            />
          )}
        </motion.section>
      </div>

      <div className="dash-bottom">
        <motion.section
          className="card recent-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.24, ease: EASE }}
        >
          <div className="card-head">
            <div>
              <h2>Dernières opérations</h2>
              <p>Vos mouvements les plus récents</p>
            </div>
            <button type="button" className="link-btn" onClick={() => setPage('transactions')}>
              Tout voir
              <ArrowRight size={15} />
            </button>
          </div>
          {recent.length > 0 ? (
            <div className="tx-list">
              {recent.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  currency={currency}
                  showDate
                  compact
                  onOpen={(item) =>
                    openModal({ type: 'transaction', mode: item.type, transaction: item })
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              icon={ArrowLeftRight}
              title="Aucune opération"
              text="Ajoutez votre premier revenu ou votre première dépense."
              action={
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => openModal({ type: 'transaction', mode: 'expense' })}
                >
                  Ajouter une opération
                </button>
              }
            />
          )}
        </motion.section>

        <motion.section
          className="card upcoming-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.28, ease: EASE }}
        >
          <div className="card-head">
            <div>
              <h2>À venir</h2>
              <p>Vos prochaines charges</p>
            </div>
            <button type="button" className="link-btn" onClick={() => setPage('recurring')}>
              Gérer
              <ArrowRight size={15} />
            </button>
          </div>

          {upcoming.length > 0 ? (
            <div className="upcoming-list">
              {upcoming.map((charge) => {
                const date = parseISODate(charge.nextDate);
                const late = charge.nextDate < todayISO();
                return (
                  <button
                    key={charge.id}
                    type="button"
                    className="upcoming-item"
                    onClick={() => setPage('recurring')}
                  >
                    <span className={`due-badge ${late ? 'is-late' : ''}`}>
                      <strong>{date.getDate()}</strong>
                      <span>{formatMonthShort(date)}</span>
                    </span>
                    <span className="upcoming-text">
                      <strong>{charge.title}</strong>
                      <small className={late ? 'text-negative' : ''}>
                        {dueLabel(charge.nextDate)}
                      </small>
                    </span>
                    <span className="upcoming-amount">{formatMoney(charge.amount, currency)}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState
              compact
              icon={CalendarDays}
              title="Rien à venir"
              text="Ajoutez vos charges fixes pour anticiper les prélèvements."
              action={
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage('recurring')}
                >
                  Ajouter une charge
                </button>
              }
            />
          )}

          {recurring.length > 0 && (
            <div className="upcoming-foot">
              <span>Total mensuel estimé</span>
              <strong>{formatMoney(getMonthlyRecurringTotal(recurring), currency)}</strong>
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
