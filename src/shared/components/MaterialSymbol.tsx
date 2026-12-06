interface MaterialSymbolProps {
  name: string;
  filled?: boolean;
  size?: number;
  className?: string;
  decorative?: boolean;
  label?: string;
}

export function MaterialSymbol({
  name,
  filled = false,
  size = 22,
  className = '',
  decorative = true,
  label,
}: MaterialSymbolProps) {
  return (
    <span
      className={`m3-symbol ${filled ? 'is-filled' : ''} ${className}`}
      style={{ fontSize: `${size}px` }}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={!decorative ? label : undefined}
    >
      {name}
    </span>
  );
}
