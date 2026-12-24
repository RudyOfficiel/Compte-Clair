import type { LucideIcon } from 'lucide-react';
import { ArrowLeftRight, LayoutDashboard, PiggyBank, Plus, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import type { PageId } from '../types';
import { useUI } from '../context/UIContext';

interface Tab {
  id: PageId;
  label: string;
  icon: LucideIcon;
}

const LEFT_TABS: Tab[] = [
  { id: 'dashboard', label: 'Accueil', icon: LayoutDashboard },
  { id: 'transactions', label: 'Opérations', icon: ArrowLeftRight },
];

const RIGHT_TABS: Tab[] = [
  { id: 'goals', label: 'Projets', icon: PiggyBank },
  { id: 'budgets', label: 'Budgets', icon: Wallet },
];

export function MobileNav() {
  const { page, setPage, openModal } = useUI();

  const renderTab = (tab: Tab) => {
    const Icon = tab.icon;
    const active = page === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        className={`mobile-tab ${active ? 'is-active' : ''}`}
        onClick={() => setPage(tab.id)}
        aria-current={active ? 'page' : undefined}
      >
        {active && (
          <motion.span
            layoutId="mobile-active"
            className="mobile-tab-indicator"
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          />
        )}
        <Icon size={21} strokeWidth={active ? 2.4 : 2} />
        <span>{tab.label}</span>
      </button>
    );
  };

  return (
    <nav className="mobile-nav" aria-label="Navigation mobile">
      {LEFT_TABS.map(renderTab)}
      <div className="mobile-fab-slot">
        <motion.button
          type="button"
          className="mobile-fab"
          onClick={() => openModal({ type: 'transaction', mode: 'expense' })}
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.04 }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          aria-label="Nouvelle opération"
        >
          <Plus size={26} strokeWidth={2.5} />
        </motion.button>
      </div>
      {RIGHT_TABS.map(renderTab)}
    </nav>
  );
}
