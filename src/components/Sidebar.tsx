import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeftRight,
  LayoutDashboard,
  PiggyBank,
  Plus,
  Repeat,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { PageId } from '../types';
import { useUI } from '../context/UIContext';
import { useAppStore } from '../store/useAppStore';
import { Avatar } from './Avatar';
import { Logo } from './Logo';

interface NavItem {
  id: PageId;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'goals', label: 'Projets d’épargne', icon: PiggyBank },
  { id: 'budgets', label: 'Budgets', icon: Wallet },
  { id: 'recurring', label: 'Charges récurrentes', icon: Repeat },
];

export function Sidebar() {
  const { page, setPage, openModal } = useUI();
  const name = useAppStore((state) => state.settings.name);

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <button type="button" className="sidebar-logo-btn" onClick={() => setPage('dashboard')} aria-label="Compte Clair — Accueil">
          <Logo />
        </button>
        <button
          type="button"
          className="btn btn-primary sidebar-add"
          onClick={() => openModal({ type: 'transaction', mode: 'expense' })}
        >
          <Plus size={18} strokeWidth={2.4} />
          Nouvelle opération
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Navigation principale">
        <span className="nav-section-label">Mon espace</span>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${active ? 'is-active' : ''}`}
              onClick={() => setPage(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="nav-active-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="nav-item-icon">
                <Icon size={19} strokeWidth={active ? 2.3 : 2} />
              </span>
              <span className="nav-item-label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-security">
          <span className="security-icon">
            <ShieldCheck size={17} />
          </span>
          <div>
            <strong>Données locales</strong>
            <span>Stockées sur cet appareil</span>
          </div>
        </div>
        <button
          type="button"
          className={`sidebar-profile ${page === 'settings' ? 'is-active' : ''}`}
          onClick={() => setPage('settings')}
        >
          <Avatar name={name} size="sm" />
          <span className="sidebar-profile-text">
            <strong>{name}</strong>
            <small>Compte personnel</small>
          </span>
          <Settings size={17} />
        </button>
      </div>
    </aside>
  );
}
