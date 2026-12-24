import { initials } from '../lib/format';

export function Avatar({
  name,
  size = 'md',
  className = '',
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  return (
    <span className={`avatar avatar--${size} ${className}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
