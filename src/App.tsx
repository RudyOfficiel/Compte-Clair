import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PageId } from './types';
import { UIProvider, useUI } from './context/UIContext';
import { useAppStore } from './store/useAppStore';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { MobileNav } from './components/MobileNav';
import { AppLock } from './components/AppLock';
import { ModalHost } from './components/ModalHost';
import { Toasts } from './components/Toasts';
import { Confetti } from './components/Confetti';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { Goals } from './pages/Goals';
import { Budgets } from './pages/Budgets';
import { Recurring } from './pages/Recurring';
import { Settings } from './pages/Settings';

function renderPage(page: PageId) {
  switch (page) {
    case 'dashboard':
      return <Dashboard />;
    case 'transactions':
      return <Transactions />;
    case 'goals':
      return <Goals />;
    case 'budgets':
      return <Budgets />;
    case 'recurring':
      return <Recurring />;
    case 'settings':
      return <Settings />;
  }
}

function useThemeEffect(theme: 'light' | 'dark' | 'system') {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      const root = document.documentElement;
      root.dataset.theme = resolved;
      root.style.colorScheme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', resolved === 'dark' ? '#070B14' : '#F4F7FB');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}

function AppContent() {
  const { page, locked, lockNow } = useUI();
  const theme = useAppStore((state) => state.settings.theme);
  const pinHash = useAppStore((state) => state.settings.pinHash);
  useThemeEffect(theme);

  const pinEnabled = Boolean(pinHash);
  const showLock = pinEnabled && locked;

  // Lock automatically when the app goes to the background or after 3 minutes without activity.
  useEffect(() => {
    if (!pinEnabled || locked) return;
    const INACTIVITY_LOCK_MS = 3 * 60 * 1000;
    let timer = window.setTimeout(lockNow, INACTIVITY_LOCK_MS);
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lockNow, INACTIVITY_LOCK_MS);
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'mousemove', 'wheel'];
    events.forEach((event) => window.addEventListener(event, restart, { passive: true }));
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') lockNow();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, restart));
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pinEnabled, locked, lockNow]);

  return (
    <>
      <div
        className={`app-shell ${showLock ? 'is-locked' : ''}`}
        aria-hidden={showLock || undefined}
        inert={showLock}
      >
        <Sidebar />
        <div className="main-area">
          <Topbar />
          <div className="content-wrap">
            <AnimatePresence mode="wait" initial={false}>
              <motion.main
                key={page}
                className="page"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                {renderPage(page)}
              </motion.main>
            </AnimatePresence>
          </div>
          <MobileNav />
        </div>
      </div>

      {showLock && <AppLock />}
      {!showLock && <ModalHost />}
      <Toasts />
      <Confetti />
    </>
  );
}

export default function App() {
  return (
    <UIProvider>
      <AppContent />
    </UIProvider>
  );
}
