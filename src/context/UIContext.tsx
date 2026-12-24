import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Budget, PageId, RecurringCharge, SavingsGoal, Transaction } from '../types';

export type ConfirmTone = 'danger' | 'primary';
export type ConfirmIcon = 'trash' | 'warning' | 'check' | 'info' | 'lock';

export type ModalState =
  | { type: 'transaction'; mode: 'income' | 'expense'; transaction?: Transaction }
  | { type: 'goal'; goal?: SavingsGoal }
  | { type: 'goal-fund'; goalId: string; direction: 'deposit' | 'withdraw' }
  | { type: 'budget'; budget?: Budget }
  | { type: 'recurring'; charge?: RecurringCharge }
  | {
      type: 'confirm';
      title: string;
      message: string;
      confirmLabel?: string;
      cancelLabel?: string;
      tone?: ConfirmTone;
      icon?: ConfirmIcon;
      onConfirm: () => void;
    }
  | { type: 'pin-setup' }
  | { type: 'pin-disable' };

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface UIContextValue {
  page: PageId;
  setPage: (page: PageId) => void;
  modal: ModalState | null;
  openModal: (modal: ModalState) => void;
  closeModal: () => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
  celebrating: boolean;
  celebrate: () => void;
  locked: boolean;
  lockNow: () => void;
  unlock: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [page, setPageState] = useState<PageId>('dashboard');
  const [modal, setModal] = useState<ModalState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [celebrating, setCelebrating] = useState(false);
  const [locked, setLocked] = useState(true);
  const toastId = useRef(0);
  const celebrateTimer = useRef<number | null>(null);

  const setPage = useCallback((next: PageId) => {
    setPageState(next);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openModal = useCallback((next: ModalState) => setModal(next), []);
  const closeModal = useCallback(() => setModal(null), []);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      toastId.current += 1;
      const id = toastId.current;
      setToasts((current) => [...current.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 3600);
    },
    [],
  );

  const celebrate = useCallback(() => {
    setCelebrating(true);
    if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current);
    celebrateTimer.current = window.setTimeout(() => setCelebrating(false), 1900);
  }, []);

  const lockNow = useCallback(() => {
    setModal(null);
    setLocked(true);
  }, []);
  const unlock = useCallback(() => setLocked(false), []);

  const value = useMemo<UIContextValue>(
    () => ({
      page,
      setPage,
      modal,
      openModal,
      closeModal,
      toasts,
      notify,
      dismissToast,
      celebrating,
      celebrate,
      locked,
      lockNow,
      unlock,
    }),
    [
      page,
      setPage,
      modal,
      openModal,
      closeModal,
      toasts,
      notify,
      dismissToast,
      celebrating,
      celebrate,
      locked,
      lockNow,
      unlock,
    ],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(): UIContextValue {
  const context = useContext(UIContext);
  if (!context) throw new Error('useUI doit être utilisé dans UIProvider');
  return context;
}
