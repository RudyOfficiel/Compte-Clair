import { useId } from 'react';

export function LogoMark({
  size = 40,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const rawId = useId().replace(/:/g, '');
  const gradientId = `logo-bg-${rawId}`;
  const glowId = `logo-glow-${rawId}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="40" y1="24" x2="480" y2="500" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3A78FF" />
          <stop offset="0.5" stopColor="#1A4AD0" />
          <stop offset="1" stopColor="#081F4D" />
        </linearGradient>
        <radialGradient id={glowId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(382 96) rotate(125) scale(230)">
          <stop stopColor="#9BE7FF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#9BE7FF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="512" height="512" rx="136" fill={`url(#${gradientId})`} />
      <rect width="512" height="512" rx="136" fill={`url(#${glowId})`} />
      <circle cx="256" cy="256" r="172" stroke="white" strokeOpacity="0.09" strokeWidth="2" />
      <path
        d="M343.7 177 A118 118 0 1 0 343.7 335"
        stroke="white"
        strokeWidth="46"
        strokeLinecap="round"
      />
      <path
        d="M220 284 L260 244 L286 270 L341 211"
        stroke="#93E5FF"
        strokeWidth="24"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M301 210 H343 V252"
        stroke="#93E5FF"
        strokeWidth="24"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  compact = false,
  light = false,
}: {
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <div className={`logo ${light ? 'logo--light' : ''}`}>
      <LogoMark size={compact ? 34 : 42} />
      {!compact && (
        <div className="logo-text">
          <span className="logo-name">
            Compte <em>Clair</em>
          </span>
          <span className="logo-sub">Finance personnelle</span>
        </div>
      )}
    </div>
  );
}
