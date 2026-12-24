import { useRef, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useUI } from '../../context/UIContext';
import { useSound } from '../../hooks/useSound';
import { hashPin, verifyPin } from '../../lib/pin';
import { Modal } from '../Modal';
import { PinPad } from '../PinPad';

export function PinSetupModal({ onClose }: { onClose: () => void }) {
  const setPinHash = useAppStore((state) => state.setPinHash);
  const { notify, unlock } = useUI();
  const sound = useSound();
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [first, setFirst] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const busyRef = useRef(false);

  const handleChange = async (next: string) => {
    if (busyRef.current) return;
    setPin(next);
    if (error) setError('');
    if (next.length !== 4) return;

    if (step === 'create') {
      busyRef.current = true;
      setBusy(true);
      setFirst(next);
      window.setTimeout(() => {
        setPin('');
        setStep('confirm');
        setBusy(false);
        busyRef.current = false;
      }, 200);
      return;
    }

    if (next !== first) {
      busyRef.current = true;
      setBusy(true);
      setError('Les deux codes ne correspondent pas. Choisissez un nouveau code.');
      setShakeKey((key) => key + 1);
      sound('warning');
      window.setTimeout(() => {
        setPin('');
        setFirst('');
        setStep('create');
        setBusy(false);
        busyRef.current = false;
      }, 460);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const hash = await hashPin(next);
      unlock();
      setPinHash(hash);
      notify('Code d’accès activé');
      sound('unlock');
      onClose();
    } catch {
      setError('Impossible d’enregistrer le code. Réessayez.');
      setPin('');
      setStep('create');
      setFirst('');
      setBusy(false);
      busyRef.current = false;
    }
  };

  return (
    <Modal
      title={step === 'create' ? 'Choisissez votre code' : 'Confirmez votre code'}
      subtitle={
        step === 'create'
          ? 'Un code à 4 chiffres pour verrouiller l’accès à Compte Clair.'
          : 'Saisissez-le une seconde fois pour éviter toute erreur.'
      }
      onClose={onClose}
      size="sm"
      className="pin-modal"
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Annuler
        </button>
      }
    >
      <div className="pin-modal-body">
        <span className="pin-modal-icon">
          <Lock size={22} />
        </span>
        <PinPad
          value={pin}
          onChange={handleChange}
          disabled={busy}
          shakeKey={shakeKey}
          label={step === 'create' ? 'Nouveau code' : 'Confirmation du code'}
        />
        <p className={`pin-feedback ${error ? 'is-error' : ''}`} role="alert">
          {busy ? (step === 'confirm' && !error ? 'Vérification…' : '\u00A0') : error || '\u00A0'}
        </p>
        <p className="pin-note">
          <ShieldCheck size={14} />
          Le code reste sur cet appareil et n’est jamais inclus dans vos sauvegardes.
        </p>
      </div>
    </Modal>
  );
}

export function PinDisableModal({ onClose }: { onClose: () => void }) {
  const pinHash = useAppStore((state) => state.settings.pinHash);
  const setPinHash = useAppStore((state) => state.setPinHash);
  const { notify } = useUI();
  const sound = useSound();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const busyRef = useRef(false);

  const handleChange = async (next: string) => {
    if (busyRef.current) return;
    setPin(next);
    if (error) setError('');
    if (next.length !== 4) return;

    busyRef.current = true;
    setBusy(true);
    const valid = await verifyPin(next, pinHash);
    if (valid) {
      setPinHash(null);
      notify('Code d’accès désactivé', 'info');
      sound('unlock');
      onClose();
      return;
    }
    window.setTimeout(() => {
      setError('Code incorrect. Réessayez.');
      setShakeKey((key) => key + 1);
      setPin('');
      setBusy(false);
      busyRef.current = false;
      sound('warning');
    }, 280);
  };

  return (
    <Modal
      title="Désactiver le code d’accès"
      subtitle="Confirmez votre code actuel pour retirer le verrouillage."
      onClose={onClose}
      size="sm"
      className="pin-modal"
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Annuler
        </button>
      }
    >
      <div className="pin-modal-body">
        <span className="pin-modal-icon pin-modal-icon--soft">
          <Lock size={22} />
        </span>
        <PinPad
          value={pin}
          onChange={handleChange}
          disabled={busy}
          shakeKey={shakeKey}
          label="Code actuel"
        />
        <p className={`pin-feedback ${error ? 'is-error' : ''}`} role="alert">
          {busy ? 'Vérification…' : error || '\u00A0'}
        </p>
      </div>
    </Modal>
  );
}
