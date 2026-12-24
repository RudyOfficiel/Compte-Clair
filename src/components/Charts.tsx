import { useId } from 'react';
import { motion } from 'motion/react';
import type { BalancePoint, MonthFlow } from '../lib/finance';
import { formatDayMonth } from '../lib/date';
import { formatCompactMoney, formatMoney } from '../lib/format';

interface Point {
  x: number;
  y: number;
}

function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
    const previous = points[index - 1];
    const controlX = (previous.x + point.x) / 2;
    return `${path} C ${controlX.toFixed(2)} ${previous.y.toFixed(2)}, ${controlX.toFixed(2)} ${point.y.toFixed(2)}, ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }, '');
}

export function Sparkline({
  points,
  negative = false,
  currency,
}: {
  points: BalancePoint[];
  negative?: boolean;
  currency: string;
}) {
  const rawId = useId().replace(/:/g, '');
  const gradientId = `spark-${rawId}`;
  if (points.length === 0) return null;

  const width = 340;
  const height = 124;
  const padX = 8;
  const padTop = 14;
  const padBottom = 12;
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  const lo = span === 0 ? min - Math.max(1, Math.abs(min) * 0.02) : min - span * 0.2;
  const hi = span === 0 ? max + Math.max(1, Math.abs(max) * 0.02) : max + span * 0.14;
  const coords: Point[] = points.map((point, index) => ({
    x: padX + (index / Math.max(1, points.length - 1)) * (width - padX * 2),
    y: padTop + (1 - (point.value - lo) / (hi - lo)) * (height - padTop - padBottom),
  }));
  const line = smoothPath(coords);
  const first = coords[0];
  const last = coords[coords.length - 1];
  const area = `${line} L ${last.x.toFixed(2)} ${height} L ${first.x.toFixed(2)} ${height} Z`;
  const strokeColor = negative ? '#FF9A9F' : '#8FE0FF';
  const lastValue = points[points.length - 1].value;

  return (
    <div className="sparkline">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Évolution du solde : ${formatMoney(lastValue, currency)} au ${formatDayMonth(points[points.length - 1].date)}`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.28, 0.56, 0.84].map((fraction) => (
          <line
            key={fraction}
            x1={padX}
            x2={width - padX}
            y1={height * fraction}
            y2={height * fraction}
            stroke="rgba(255,255,255,0.1)"
            strokeDasharray="3 7"
            strokeWidth="1"
          />
        ))}
        <motion.path
          d={area}
          fill={`url(#${gradientId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
        />
        <motion.path
          d={line}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.circle
          cx={last.x}
          cy={last.y}
          r="4.6"
          fill={strokeColor}
          stroke="#0A2352"
          strokeWidth="2.2"
          initial={{ opacity: 0, scale: 0.2 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9, type: 'spring', stiffness: 260, damping: 16 }}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        />
      </svg>
      <div className="sparkline-dates">
        <span>{formatDayMonth(points[0].date)}</span>
        <span>{formatDayMonth(points[points.length - 1].date)}</span>
      </div>
    </div>
  );
}

export function Donut({
  value,
  limit,
  size = 152,
  label = 'du budget',
}: {
  value: number;
  limit: number;
  size?: number;
  label?: string;
}) {
  const ratio = limit > 0 ? Math.min(1, Math.max(0, value / limit)) : 0;
  const rounded = limit > 0 ? Math.round((value / limit) * 100) : 0;
  const over = limit > 0 && value > limit;
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const strokeColor = over ? 'var(--red)' : 'var(--blue)';

  return (
    <div
      className={`donut ${over ? 'is-over' : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${Math.min(rounded, 999)} % ${over ? 'dépassé' : label}`}
    >
      <svg viewBox="0 0 160 160">
        <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--donut-track)" strokeWidth="14" />
        <motion.circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - ratio) }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          transform="rotate(-90 80 80)"
        />
      </svg>
      <div className="donut-center">
        <strong>{rounded}%</strong>
        <span>{over ? 'dépassé' : label}</span>
      </div>
    </div>
  );
}

function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / 10 ** exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * 10 ** exponent;
}

export function FlowBars({ data, currency }: { data: MonthFlow[]; currency: string }) {
  const rawMax = Math.max(1, ...data.flatMap((flow) => [flow.income, flow.expense]));
  const max = niceCeil(rawMax * 1.12);
  const ticks = [0, 0.5, 1];

  return (
    <div
      className="flow-chart"
      role="img"
      aria-label={`Revenus et dépenses des six derniers mois : ${data
        .map((flow) => `${flow.label} ${formatMoney(flow.income, currency)} de revenus et ${formatMoney(flow.expense, currency)} de dépenses`)
        .join(', ')}`}
    >
      <div className="flow-y" aria-hidden="true">
        {[...ticks].reverse().map((tick) => (
          <span key={tick}>{formatCompactMoney(max * tick, currency)}</span>
        ))}
      </div>
      <div className="flow-plot">
        <div className="flow-grid" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} />
          ))}
        </div>
        <div className="flow-cols">
          {data.map((flow, index) => (
            <div className="flow-col" key={flow.key}>
              <div className="flow-tip">
                <strong>
                  {flow.label}
                  {flow.isCurrent ? ' · en cours' : ''}
                </strong>
                <span>
                  <i className="dot dot--income" /> Revenus
                  <b>{formatMoney(flow.income, currency)}</b>
                </span>
                <span>
                  <i className="dot dot--expense" /> Dépenses
                  <b>{formatMoney(flow.expense, currency)}</b>
                </span>
              </div>
              <div className="flow-bars">
                <motion.span
                  className="flow-bar flow-bar--income"
                  initial={{ height: '0%' }}
                  animate={{
                    height: flow.income > 0 ? `${Math.max(3, (flow.income / max) * 100)}%` : '0%',
                  }}
                  transition={{ duration: 0.72, delay: 0.08 * index, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.span
                  className="flow-bar flow-bar--expense"
                  initial={{ height: '0%' }}
                  animate={{
                    height: flow.expense > 0 ? `${Math.max(3, (flow.expense / max) * 100)}%` : '0%',
                  }}
                  transition={{
                    duration: 0.72,
                    delay: 0.08 * index + 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <span aria-hidden="true" />
      <div className="flow-x" aria-hidden="true">
        {data.map((flow) => (
          <span key={flow.key} className={flow.isCurrent ? 'is-current' : ''}>
            {flow.label}
          </span>
        ))}
      </div>
    </div>
  );
}
