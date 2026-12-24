import { useMemo } from 'react';
import { motion } from 'motion/react';
import { useUI } from '../context/UIContext';

const COLORS = ['#3A78FF', '#8FE0FF', '#FFFFFF', '#34D399', '#FBBF24', '#FF8A8F', '#A5B4FC'];

export function Confetti() {
  const { celebrating } = useUI();
  const pieces = useMemo(
    () =>
      Array.from({ length: 46 }, (_, index) => {
        const angle = (Math.PI * 2 * index) / 46 + (Math.random() - 0.5) * 0.5;
        const distance = 150 + Math.random() * 250;
        return {
          id: index,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance * 0.7 - 80,
          fall: 180 + Math.random() * 180,
          rotate: (Math.random() - 0.5) * 720,
          size: 6 + Math.random() * 7,
          width: 5 + Math.random() * 6,
          color: COLORS[index % COLORS.length],
          round: index % 3 === 0,
          duration: 1.35 + Math.random() * 0.4,
          delay: (index % 6) * 0.015,
        };
      }),
    [celebrating],
  );

  if (!celebrating) return null;

  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((piece) => (
        <motion.span
          key={piece.id}
          className="confetti-piece"
          style={{
            width: piece.width,
            height: piece.round ? piece.width : piece.size,
            borderRadius: piece.round ? '50%' : 2,
            backgroundColor: piece.color,
          }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{
            x: [0, piece.x * 0.6, piece.x],
            y: [0, piece.y, piece.y + piece.fall],
            opacity: [0, 1, 1, 0],
            scale: [0.4, 1, 0.75],
            rotate: [0, piece.rotate * 0.6, piece.rotate],
          }}
          transition={{
            duration: piece.duration,
            delay: piece.delay,
            times: [0, 0.32, 1],
            ease: [0.15, 0.7, 0.3, 1],
          }}
        />
      ))}
    </div>
  );
}
