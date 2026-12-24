import { CircleCheck, Info, Lock, Trash2, TriangleAlert } from 'lucide-react';
import type { ConfirmIcon, ModalState } from '../../context/UIContext';
import { Modal } from '../Modal';

type ConfirmModalState = Extract<ModalState, { type: 'confirm' }>;

const ICONS: Record<ConfirmIcon, typeof Trash2> = {
  trash: Trash2,
  warning: TriangleAlert,
  check: CircleCheck,
  info: Info,
  lock: Lock,
};

export function ConfirmModal({
  modal,
  onClose,
}: {
  modal: ConfirmModalState;
  onClose: () => void;
}) {
  const Icon = ICONS[modal.icon ?? (modal.tone === 'danger' ? 'trash' : 'info')];
  const tone = modal.tone ?? 'danger';
  return (
    <Modal
      title={modal.title}
      onClose={onClose}
      size="sm"
      className="confirm-modal"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} data-autofocus>
            {modal.cancelLabel ?? 'Annuler'}
          </button>
          <button
            type="button"
            className={tone === 'danger' ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={() => {
              modal.onConfirm();
              onClose();
            }}
          >
            {modal.confirmLabel ?? 'Confirmer'}
          </button>
        </>
      }
    >
      <div className={`confirm-body confirm-body--${tone}`}>
        <span className="confirm-icon">
          <Icon size={24} />
        </span>
        <p>{modal.message}</p>
      </div>
    </Modal>
  );
}
