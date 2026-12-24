import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Lock, RotateCcw, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useUI } from '../context/UIContext';
import { verifyPin } from '../lib/pin';
import { greeting } from '../lib/format';
import { useSound } from '../hooks/useSound';
import { Avatar } from './Avatar';
import { LogoMark } from './Logo';
import { PinPad } from './PinPad';

export function AppLock() {
  const pinHash = useAppStore((state) => state.settings.pinHash);
  const name = useAppStore((state) => state.settings.name);
  const clearAll = useAppStore((state) => state.clearAll);
  const { unlock, setPage, notify } = useUI();
  const sound = useSound();
  const [mode, setMode] = useState<'pin' | 'reset'>('pin');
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
      sound('unlock');
      window.setTimeout(() => {
        busyRef.current = false;
        setBusy(false);
        unlock();
      }, 180);
      return;
    }
    window.setTimeout(() => {
      setError('Code incorrect. Réessayez.');
      setShakeKey((key) => key + 1);
      setPin('');
      setBusy(false);
      busyRef.current = false;
      sound('warning');
    }, 260);
  };

  const openReset = () => {
    setPin('');
    setError('');
    setMode('reset');
  };

  const backToPin = () => {
    setPin('');
    setError('');
    setMode('pin');
  };

  const handleReset = () => {
    clearAll();
    setPage('dashboard');
    notify('Données effacées. Vous pouvez créer un nouveau code dans les réglages.', 'info');
    unlock();
  };

  return (
    <div className="lock-screen">
      <div className="lock-orbs" aria-hidden="true">
        <div className="lock-orb lock-orb--one" />
        <div className="lock-orb lock-orb--two" />
      </div>
      <div className="lock-top">
        <div className="lock-brand">
          <LogoMark size={36} />
          <span>
            Compte <b>Clair</b>
          </span>
        </div>
        <span className="lock-local">
          <ShieldCheck size={15} />
          Espace local sécurisé
        </span>
      </div>

      {mode === 'pin' ? (
        <motion.div
          key="pin"
          className="lock-card"
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <Avatar name={name} size="lg" />
          <p className="lock-greeting">{greeting()},</p>
          <h1>{name.trim().split(/\s+/)[0] || 'bon retour'}</h1>
          <p className="lock-sub">
            Saisissez votre code à 4 chiffres pour déverrouiller votre espace.
          </p>

          <PinPad
            value={pin}
            onChange={handleChange}
            disabled={busy}
            shakeKey={shakeKey}
            label="Code de déverrouillage"
          />
          <p className={`pin-feedback ${error ? 'is-error' : ''}`} role="alert">
            {busy ? 'Vérification…' : error || '\u00A0'}
          </p>
          <button type="button" className="lock-forgot" onClick={openReset}>
            Code oublié ?
          </button>
        </motion.div>
      ) : (
        <motion.div
          key="reset"
          className="lock-card lock-card--reset"
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="lock-reset-icon">
            <TriangleAlert size={26} />
          </span>
          <p className="lock-greeting">Code oublié</p>
          <h1>Recommencer à zéro</h1>
          <p className="lock-sub">
            Pour votre sécurité, le code ne peut pas être récupéré. Vous pouvez effacer les données
            locales de l’application, puis créer un nouveau code dans les réglages.
          </p>
          <div className="lock-reset-warning">
            <Lock size={16} />
            <span>
              Toutes les opérations, budgets, projets et réglages enregistrés sur cet appareil
              seront supprimés.
            </span>
          </div>
          <div className="lock-reset-actions">
            <button type="button" className="btn btn-light" onClick={backToPin}>
              Revenir au code
            </button>
            <button type="button" className="btn btn-danger" onClick={handleReset}>
              <RotateCcw size={16} />
              Effacer et recommencer
            </button>
          </div>
        </motion.div>
      )}

      <p className="lock-foot">Vos données restent sur cet appareil.</p>
    </div>
  );
}
