import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CalendarDays, ChevronRight } from 'lucide-react';
import type { PageId } from '../types';
import { useUI } from '../context/UIContext';
import { useAppStore } from '../store/useAppStore';
import { formatDateLong, formatMonthShort, parseISODate, todayISO } from '../lib/date';
import { dueLabel } from '../lib/date';
import { formatMoney } from '../lib/format';
import { getUpcomingCharges } from '../lib/finance';
import { Avatar } from './Avatar';
import { CategoryIcon } from './CategoryIcon';
import { LogoMark } from './Logo';

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Vue d’ensemble',
  transactions: 'Transactions',
  goals: 'Projets d’épargne',
  budgets: 'Budgets',
  recurring: 'Charges récurrentes',
  settings: 'Réglages',
};

export function Topbar() {
  const { page, setPage } = useUI();
  const name = useAppStore((state) => state.settings.name);
  const currency = useAppStore((state) => state.settings.currency);
  const recurring = useAppStore((state) => state.recurring);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const upcoming = getUpcomingCharges(recurring, 3);
  const hasUpcoming = recurring.length > 0;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <LogoMark size={32} />
        <span className="topbar-brand-name">
          Compte <b>Clair</b>
        </span>
      </div>

      <div className="topbar-title">
        <h1>{PAGE_TITLES[page]}</h1>
        <p>{formatDateLong(todayISO())}</p>
      </div>

      <div className="topbar-actions">
        <div className="bell-wrap" ref={wrapRef}>
          <button
            type="button"
            className={`icon-btn topbar-icon-btn ${open ? 'is-active' : ''}`}
            onClick={() => setOpen((value) => !value)}
            aria-label="Voir les échéances à venir"
            aria-expanded={open}
          >
            <Bell size={19} />
            {hasUpcoming && <span className="bell-dot" />}
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                className="bell-popover"
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="bell-popover-head">
                  <span className="bell-popover-icon">
                    <CalendarDays size={18} />
                  </span>
                  <div>
                    <strong>Échéances à venir</strong>
                    <span>Vos prochaines charges récurrentes</span>
                  </div>
                </div>

                {upcoming.length > 0 ? (
                  <div className="bell-list">
                    {upcoming.map((charge) => {
                      const date = parseISODate(charge.nextDate);
                      const late = charge.nextDate < todayISO();
                      return (
                        <button
                          key={charge.id}
                          type="button"
                          className="bell-item"
                          onClick={() => {
                            setOpen(false);
                            setPage('recurring');
                          }}
                        >
                          <span className={`due-badge ${late ? 'is-late' : ''}`}>
                            <strong>{date.getDate()}</strong>
                            <span>{formatMonthShort(date)}</span>
                          </span>
                          <CategoryIcon category={charge.category} size="sm" />
                          <span className="bell-item-text">
                            <strong>{charge.title}</strong>
                            <small className={late ? 'text-negative' : ''}>
                              {dueLabel(charge.nextDate)}
                            </small>
                          </span>
                          <span className="bell-item-amount">{formatMoney(charge.amount, currency)}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="bell-empty">Aucune charge récurrente enregistrée.</p>
                )}

                <button
                  type="button"
                  className="bell-footer"
                  onClick={() => {
                    setOpen(false);
                    setPage('recurring');
                  }}
                >
                  Gérer mes charges
                  <ChevronRight size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          className="topbar-avatar"
          onClick={() => setPage('settings')}
          aria-label="Ouvrir les réglages"
        >
          <Avatar name={name} size="sm" />
        </button>
      </div>
    </header>
  );
}
