import { useEffect, useRef, useState } from 'react';
import { animate } from 'motion/react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Smoothly counts a value from its previous value to the new target. */
export function useAnimatedNumber(target: number, duration = 0.75, from = 0): number {
  const [display, setDisplay] = useState(from);
  const previous = useRef(from);

  useEffect(() => {
    if (prefersReducedMotion()) {
      previous.current = target;
      setDisplay(target);
      return;
    }
    const controls = animate(previous.current, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => setDisplay(value),
      onComplete: () => {
        previous.current = target;
        setDisplay(target);
      },
    });
    previous.current = target;
    return () => controls.stop();
  }, [target, duration]);

  return display;
}
