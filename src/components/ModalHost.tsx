import { Fragment, type ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import { useUI, type ModalState } from '../context/UIContext';
import { BudgetModal } from './modals/BudgetModal';
import { ConfirmModal } from './modals/ConfirmModal';
import { GoalFundModal } from './modals/GoalFundModal';
import { GoalModal } from './modals/GoalModal';
import { PinDisableModal, PinSetupModal } from './modals/PinModals';
import { RecurringModal } from './modals/RecurringModal';
import { TransactionModal } from './modals/TransactionModal';

function modalKey(modal: ModalState): string {
  switch (modal.type) {
    case 'transaction':
      return `transaction-${modal.transaction?.id ?? 'new'}-${modal.mode}`;
    case 'goal':
      return `goal-${modal.goal?.id ?? 'new'}`;
    case 'goal-fund':
      return `goal-fund-${modal.goalId}-${modal.direction}`;
    case 'budget':
      return `budget-${modal.budget?.id ?? 'new'}`;
    case 'recurring':
      return `recurring-${modal.charge?.id ?? 'new'}`;
    case 'confirm':
      return `confirm-${modal.title}`;
    default:
      return modal.type;
  }
}

function renderModal(modal: ModalState, onClose: () => void): ReactNode {
  switch (modal.type) {
    case 'transaction':
      return (
        <TransactionModal mode={modal.mode} transaction={modal.transaction} onClose={onClose} />
      );
    case 'goal':
      return <GoalModal goal={modal.goal} onClose={onClose} />;
    case 'goal-fund':
      return (
        <GoalFundModal
          goalId={modal.goalId}
          initialDirection={modal.direction}
          onClose={onClose}
        />
      );
    case 'budget':
      return <BudgetModal budget={modal.budget} onClose={onClose} />;
    case 'recurring':
      return <RecurringModal charge={modal.charge} onClose={onClose} />;
    case 'confirm':
      return <ConfirmModal modal={modal} onClose={onClose} />;
    case 'pin-setup':
      return <PinSetupModal onClose={onClose} />;
    case 'pin-disable':
      return <PinDisableModal onClose={onClose} />;
  }
}

export function ModalHost() {
  const { modal, closeModal } = useUI();
  return (
    <AnimatePresence mode="wait">
      {modal && (
        <Fragment key={modalKey(modal)}>{renderModal(modal, closeModal)}</Fragment>
      )}
    </AnimatePresence>
  );
}
