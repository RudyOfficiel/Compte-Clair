import { getCategory } from '../data/catalog';
import { hexToRgba } from '../lib/color';

export function CategoryIcon({
  category,
  size = 'md',
  plain = false,
}: {
  category: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  plain?: boolean;
}) {
  const meta = getCategory(category);
  const Icon = meta.icon;
  const iconSize = size === 'xs' ? 14 : size === 'sm' ? 16 : size === 'md' ? 20 : 24;
  return (
    <span
      className={`cat-icon cat-icon--${size} ${plain ? 'cat-icon--plain' : ''}`}
      style={{
        backgroundColor: plain ? 'transparent' : hexToRgba(meta.color, 0.13),
        color: meta.color,
      }}
      aria-hidden="true"
    >
      <Icon size={iconSize} strokeWidth={2.1} />
    </span>
  );
}
