/**
 * Silueta estilizada del Perú, dibujada para LexIA a partir de coordenadas
 * aproximadas de frontera (no es un mapa oficial ni cartográfico).
 */
const PATH =
  "M50.0 158.0 Q52.0 148.0 40.0 160.0 Q28.0 172.0 19.4 185.6 Q10.8 199.2 15.4 209.6 Q20.0 220.0 25.0 233.0 Q30.0 246.0 49.0 265.0 Q68.0 284.0 78.0 302.0 Q88.0 320.0 96.0 330.0 Q104.0 340.0 112.0 358.0 Q120.0 376.0 132.0 402.0 Q144.0 428.0 152.0 442.0 Q160.0 456.0 169.0 475.0 Q178.0 494.0 189.0 511.0 Q200.0 528.0 208.0 544.0 Q216.0 560.0 228.0 578.0 Q240.0 596.0 250.0 612.0 Q260.0 628.0 282.0 640.0 Q304.0 652.0 330.0 664.0 Q356.0 676.0 383.0 697.0 Q410.0 718.0 429.0 732.0 Q448.0 746.0 460.0 731.0 Q472.0 716.0 478.0 710.0 Q484.0 704.0 494.0 688.0 Q504.0 672.0 508.0 660.0 Q512.0 648.0 504.0 636.0 Q496.0 624.0 492.0 610.0 Q488.0 596.0 499.0 576.0 Q510.0 556.0 514.0 534.0 Q518.0 512.0 499.6 481.0 Q481.2 450.0 460.6 451.0 Q440.0 452.0 442.0 424.0 Q444.0 396.0 410.0 404.0 Q376.0 412.0 356.0 398.0 Q336.0 384.0 330.0 364.0 Q324.0 344.0 314.0 326.0 Q304.0 308.0 310.0 292.0 Q316.0 276.0 328.0 248.0 Q340.0 220.0 362.0 206.0 Q384.0 192.0 412.0 186.0 Q440.0 180.0 453.0 180.0 Q466.0 180.0 464.0 151.0 Q462.0 122.0 433.0 113.0 Q404.0 104.0 376.0 106.0 Q348.0 108.0 334.0 90.0 Q320.0 72.0 296.0 54.0 Q272.0 36.0 264.0 25.0 Q256.0 14.0 249.0 44.0 Q242.0 74.0 221.0 95.0 Q200.0 116.0 176.0 124.0 Q152.0 132.0 142.0 140.0 Q132.0 148.0 126.0 170.0 Q120.0 192.0 106.0 196.0 Q92.0 200.0 80.0 194.0 Q68.0 188.0 58.0 178.0 Q48.0 168.0 50.0 158.0Z";

const CITIES: [string, number, number, boolean?][] = [
  ["Piura", 39, 220],
  ["Chiclayo", 70, 283],
  ["Trujillo", 103, 336],
  ["Iquitos", 334, 162],
  ["Tarapoto", 210, 272],
  ["Pucallpa", 282, 347],
  ["Lima", 182, 494, true],
  ["Huancayo", 256, 495],
  ["Cusco", 385, 553],
  ["Arequipa", 402, 668],
  ["Puno", 463, 646],
  ["Tacna", 454, 732],
];

export function PeruMap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 540 770" className={className} role="img" aria-label="Silueta estilizada del Perú con sus principales ciudades">
      <defs>
        <linearGradient id="peru-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFC49A" />
          <stop offset="50%" stopColor="#F49AB6" />
          <stop offset="100%" stopColor="#B98AF0" />
        </linearGradient>
        <pattern id="peru-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill="#120E1B" opacity="0.18" />
        </pattern>
      </defs>
      <path d={PATH} fill="url(#peru-fill)" opacity="0.92" />
      <path d={PATH} fill="url(#peru-dots)" />
      <path d={PATH} fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" />
      {CITIES.map(([name, x, y, main]) => (
        <g key={name}>
          {main && <circle cx={x} cy={y} r="16" fill="#6D3BE6" opacity="0.35" className="pub-pulse" style={{ transformOrigin: `${x}px ${y}px` }} />}
          <circle cx={x} cy={y} r={main ? 7 : 4.5} fill={main ? "#6D3BE6" : "#1B1626"} stroke="#FFFFFF" strokeWidth="2" />
          <text x={x + 10} y={y + 4} fontSize={main ? 17 : 13} fontWeight={main ? 800 : 600} fill="#1B1626" fontFamily="var(--font-display)">
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}
