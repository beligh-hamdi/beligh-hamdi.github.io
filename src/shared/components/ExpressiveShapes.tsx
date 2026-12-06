interface ShapeProps {
  className?: string;
}

/**
 * M3 Expressive Cookie9Sided-inspired organic medallion
 */
export function CookieShape({ className = '' }: ShapeProps) {
  return (
    <svg viewBox="0 0 200 200" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M100 8C114 8 123 19 136 24C149 29 164 25 173 36C182 47 177 61 182 74C187 87 197 97 195 111C193 125 180 132 174 145C168 158 170 173 159 181C148 189 134 182 121 186C108 190 98 198 84 195C70 192 63 180 50 175C37 170 22 173 14 162C6 151 12 137 8 124C4 111 -1 99 4 86C9 73 21 67 27 54C33 41 31 26 42 18C53 10 67 17 80 13C87 11 93 8 100 8Z" />
    </svg>
  );
}

/**
 * M3 Expressive Clover4Leaf-inspired organic emblem
 */
export function CloverShape({ className = '' }: ShapeProps) {
  return (
    <svg viewBox="0 0 200 200" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M100 32C116 6 156 6 174 26C192 46 192 84 168 100C192 116 192 154 174 174C156 194 116 194 100 168C84 194 44 194 26 174C8 154 8 116 32 100C8 84 8 46 26 26C44 6 84 6 100 32Z" />
    </svg>
  );
}

/**
 * M3 Expressive SoftBurst-inspired emblem
 */
export function SoftBurstShape({ className = '' }: ShapeProps) {
  return (
    <svg viewBox="0 0 200 200" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M100 6C112 6 120 22 132 26C144 30 160 19 169 29C178 39 168 55 173 67C178 79 194 87 194 100C194 113 178 121 173 133C168 145 178 161 169 171C160 181 144 170 132 174C120 178 112 194 100 194C88 194 80 178 68 174C56 170 40 181 31 171C22 161 32 145 27 133C22 121 6 113 6 100C6 87 22 79 27 67C32 55 22 39 31 29C40 19 56 30 68 26C80 22 88 6 100 6Z" />
    </svg>
  );
}

/**
 * M3 Expressive Arch shape
 */
export function ArchShape({ className = '' }: ShapeProps) {
  return (
    <svg viewBox="0 0 200 200" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M24 100C24 52 58 14 100 14C142 14 176 52 176 100V164C176 177.255 165.255 188 152 188H48C34.7452 188 24 177.255 24 164V100Z" />
    </svg>
  );
}

export function CoverArtShape({
  shape,
  className = '',
}: {
  shape: 'cookie' | 'clover' | 'arch' | 'burst';
  className?: string;
}) {
  switch (shape) {
    case 'cookie':
      return <CookieShape className={className} />;
    case 'clover':
      return <CloverShape className={className} />;
    case 'arch':
      return <ArchShape className={className} />;
    case 'burst':
      return <SoftBurstShape className={className} />;
  }
}
