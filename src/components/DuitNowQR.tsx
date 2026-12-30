interface DuitNowQRProps {
  qrImageDataUrl?: string;
  size?: 'sm' | 'lg';
  label?: string;
}

export function DuitNowQR({ qrImageDataUrl, size = 'lg', label = 'DuitNow QR Code' }: DuitNowQRProps) {
  const dimensions = size === 'sm' ? 'w-16 h-16' : 'w-44 h-44';

  if (qrImageDataUrl) {
    return (
      <img
        src={qrImageDataUrl}
        alt={label}
        referrerPolicy="no-referrer"
        className={`${dimensions} object-cover rounded-lg`}
      />
    );
  }

  return (
    <svg
      className={`${dimensions} text-black`}
      viewBox="0 0 120 120"
      fill="currentColor"
      role="img"
      aria-label={label}
    >
      {/* Top-left finder */}
      <rect x="8" y="8" width="32" height="32" rx="4" />
      <rect x="14" y="14" width="20" height="20" rx="2" fill="#FFFFFF" />
      <rect x="19" y="19" width="10" height="10" rx="1" />

      {/* Top-right finder */}
      <rect x="80" y="8" width="32" height="32" rx="4" />
      <rect x="86" y="14" width="20" height="20" rx="2" fill="#FFFFFF" />
      <rect x="91" y="19" width="10" height="10" rx="1" />

      {/* Bottom-left finder */}
      <rect x="8" y="80" width="32" height="32" rx="4" />
      <rect x="14" y="86" width="20" height="20" rx="2" fill="#FFFFFF" />
      <rect x="19" y="91" width="10" height="10" rx="1" />

      {/* Deterministic QR modules */}
      <rect x="46" y="10" width="6" height="6" />
      <rect x="58" y="10" width="6" height="12" />
      <rect x="68" y="10" width="6" height="6" />
      <rect x="46" y="22" width="6" height="6" />
      <rect x="68" y="22" width="6" height="12" />
      <rect x="46" y="34" width="18" height="6" />

      <rect x="10" y="46" width="6" height="12" />
      <rect x="22" y="46" width="12" height="6" />
      <rect x="16" y="58" width="6" height="16" />
      <rect x="28" y="58" width="6" height="6" />
      <rect x="10" y="68" width="6" height="6" />
      <rect x="28" y="68" width="12" height="6" />

      <rect x="80" y="46" width="6" height="6" />
      <rect x="92" y="46" width="18" height="6" />
      <rect x="86" y="58" width="12" height="6" />
      <rect x="104" y="58" width="6" height="18" />
      <rect x="80" y="68" width="6" height="12" />
      <rect x="92" y="70" width="6" height="6" />

      <rect x="46" y="80" width="6" height="14" />
      <rect x="58" y="80" width="14" height="6" />
      <rect x="76" y="84" width="12" height="6" />
      <rect x="94" y="84" width="6" height="16" />
      <rect x="104" y="88" width="6" height="12" />
      <rect x="46" y="100" width="12" height="6" />
      <rect x="64" y="94" width="6" height="12" />
      <rect x="76" y="96" width="12" height="10" />
      <rect x="98" y="104" width="12" height="6" />

      {/* Center DuitNow RM emblem */}
      <rect x="46" y="46" width="28" height="28" rx="5" fill="#ED1C24" />
      <text
        x="60"
        y="61"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="700"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="Inter, -apple-system, sans-serif"
      >
        RM
      </text>
    </svg>
  );
}
