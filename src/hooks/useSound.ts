import { useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { playSound, unlockAudioContext, type SoundName } from '../lib/sound';

export function useSound(): (name: SoundName) => void {
  const enabled = useAppStore((state) => state.settings.soundEnabled);
  const volume = useAppStore((state) => state.settings.soundVolume);
  return useCallback(
    (name: SoundName) => {
      unlockAudioContext();
      playSound(name, enabled, volume);
    },
    [enabled, volume],
  );
}
