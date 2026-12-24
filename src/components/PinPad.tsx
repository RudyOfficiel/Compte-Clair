import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Delete } from 'lucide-react';

interface PinPadProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  length?: number;
  shakeKey?: number;
  label?: string;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PinPad({
  value,
  onChange,
  disabled = false,
  length = 4,
  shakeKey = 0,
  label = 'Code d’accès',
}: PinPadProps) {
  const addDigit = (digit: string) => {
    if (disabled || value.length >= length) return;
    onChange((value + digit).slice(0, length));
  };

  const removeDigit = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^\d$/.test(event.key) && value.length < length) {
        event.preventDefault();
        onChange((value + event.key).slice(0, length));
      } else if (event.key === 'Backspace' && value.length > 0) {
        event.preventDefault();
        onChange(value.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, length, onChange, value]);

  return (
    <div className="pinpad" data-autofocus tabIndex={-1} role="group" aria-label={label}>
      <motion.div
        key={shakeKey}
        className="pin-dots"
        animate={shakeKey > 0 ? { x: [0, -9, 9, -6, 6, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.42 }}
        role="status"
        aria-label={`${value.length} chiffre${value.length > 1 ? 's' : ''} sur ${length}`}
      >
        {Array.from({ length }, (_, index) => (
          <span
            key={index}
            className={`pin-dot ${index < value.length ? 'is-filled' : ''} ${
              index === value.length && !disabled ? 'is-active' : ''
            }`}
          />
        ))}
      </motion.div>

      <div className="pin-keys">
        {KEYS.map((key) => (
          <motion.button
            key={key}
            type="button"
            className="pin-key"
            onClick={() => addDigit(key)}
            disabled={disabled}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.035 }}
            transition={{ duration: 0.12 }}
            aria-label={key}
          >
            {key}
          </motion.button>
        ))}
        <span className="pin-key-spacer" aria-hidden="true" />
        <motion.button
          type="button"
          className="pin-key"
          onClick={() => addDigit('0')}
          disabled={disabled}
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.035 }}
          transition={{ duration: 0.12 }}
          aria-label="0"
        >
          0
        </motion.button>
        <motion.button
          type="button"
          className="pin-key pin-key--ghost"
          onClick={removeDigit}
          disabled={disabled || value.length === 0}
          whileTap={{ scale: 0.9 }}
          aria-label="Effacer le dernier chiffre"
        >
          <Delete size={23} />
        </motion.button>
      </div>
    </div>
  );
}
