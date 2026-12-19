/** Desenhos da ficha de One Piece: traço gerado aqui mesmo, sem arte oficial nem imagens. */

const times = <T,>(count: number, draw: (index: number) => T): T[] =>
  Array.from({ length: count }, (_, index) => draw(index));
const r = (value: number) => value.toFixed(1);

const ROSES = [
  [1010, 210],
  [190, 760],
] as const;

/** Carta náutica do fundo: os rumos saem de duas rosas dos ventos. */
export function SeaChart() {
  return (
    <svg aria-hidden className="op-carta">
      {ROSES.map(([x, y]) => (
        <g key={x}>
          {times(32, (i) => {
            const angle = (i * Math.PI) / 16;
            const at = (radius: number) =>
              `${r(x + radius * Math.cos(angle))} ${r(y + radius * Math.sin(angle))}`;
            return <path key={i} d={`M${at(46)}L${at(1600)}`} opacity={i % 4 ? 0.45 : 1} />;
          })}
          {[46, 52, 150].map((radius) => (
            <circle key={radius} cx={x} cy={y} r={radius} />
          ))}
          {times(8, (i) => {
            const angle = (i * Math.PI) / 4;
            const at = (radius: number, a: number) =>
              `${r(x + radius * Math.cos(a))} ${r(y + radius * Math.sin(a))}`;
            return (
              <path
                key={i}
                d={`M${at(i % 2 ? 26 : 44, angle)}L${at(9, angle + 0.39)}L${x} ${y}L${at(9, angle - 0.39)}Z`}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

const INK = '#22170e';
const PAPER = '#cbb688';

/** Gravura do cartaz sem retrato: uma figura de costas contra o sol. */
export function Engraving() {
  return (
    <svg viewBox="0 0 300 264" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="300" height="264" fill={PAPER} />
      <defs>
        <mask id="op-sol">
          <rect width="300" height="264" fill="#fff" />
          <circle cx="186" cy="112" r="60" fill="#000" />
        </mask>
      </defs>
      <g stroke={INK} fill="none">
        <g mask="url(#op-sol)">
          {times(36, (i) => (
            <path key={i} d={`M0 ${i * 5 + 2}H300`} strokeWidth={r(2.7 - i * 0.06)} />
          ))}
        </g>
        {times(17, (i) => {
          const swell = 1.6 + i * 0.12;
          const waves = times(15, (k) => `q10 ${r((k + i) % 2 ? -swell : swell)} 20 0`).join('');
          return (
            <path
              key={i}
              d={`M0 ${r(180 + i * 5.2)}${waves}`}
              strokeWidth={r(1 + i * 0.12)}
              strokeDasharray={i % 3 === 1 ? '34 9 70 14' : undefined}
            />
          );
        })}
      </g>
      <path
        fill="#1a110a"
        d="M78 264c2-40 8-74 30-92c14-10 25-12 31-17c2-5 1-10-1-14c-8-8-10-20-8-31c3-17 15-26 29-25c15 1 25 11 25 27c0 12-4 21-10 28c-1 5-1 10 2 14c9 6 24 7 36 18c10 10 15 25 20 41c10 14 28 20 50 18c-12 10-24 13-34 12c8 7 16 11 27 12c-13 6-26 6-36 3l4 6z"
      />
      <path
        fill="#1a110a"
        d="M131 104c-6 18-4 36-12 56c14 8 62 8 78 0c-9-18-6-38-12-56zM100 104q14-4 28-5q2-25 30-26q28 1 30 26q14 1 28 5q-58 15-116 0z"
      />
      <path
        d="M139 158c10 8 26 9 37 0M112 178c-9 24-12 52-12 86M204 180c8 24 11 50 12 84M158 170V264"
        stroke={PAPER}
        strokeWidth="1.3"
        fill="none"
      />
      <path d="M97 154L226 246" stroke="#1a110a" strokeWidth="8" />
      <path d="M94 151l16 12M107 170l10-14" stroke="#1a110a" strokeWidth="6" />
      <path d="M112 163L222 242" stroke={PAPER} strokeWidth="1" />
    </svg>
  );
}

const FRUIT = 'M75 40c34-12 62 8 62 46c0 36-28 64-62 68c-34-4-62-32-62-68c0-38 28-58 62-46z';
const SPIRALS = [
  [75, 74],
  [42, 66],
  [108, 66],
  [26, 98],
  [58, 104],
  [92, 104],
  [124, 98],
  [42, 134],
  [75, 136],
  [108, 134],
] as const;

const spiral = (x: number, y: number, turn: number) =>
  times(90, (i) => {
    const t = i / 18;
    const radius = (18.5 * t) / 5;
    const angle = t * 2 * Math.PI + turn;
    return `${i ? 'L' : 'M'}${r(x + radius * Math.cos(angle))} ${r(y + radius * Math.sin(angle))}`;
  }).join('');

/** Akuma no Mi em gravura: só traço. */
export function DevilFruit() {
  return (
    <svg viewBox="0 0 150 160" aria-hidden className="op-fruta-arte">
      <defs>
        <clipPath id="op-fruta">
          <path d={FRUIT} />
        </clipPath>
      </defs>
      <path d={FRUIT} strokeWidth="1.8" />
      <g clipPath="url(#op-fruta)">
        {SPIRALS.map(([x, y], i) => (
          <path key={i} d={spiral(x, y, i * 0.9)} />
        ))}
      </g>
      <path
        d="M75 40C73 26 78 14 92 8c9-3 14 4 9 9c-4 4-9 0-7-4M75 38C62 18 44 14 30 20c8 14 26 22 45 18M30 20c16 2 30 8 45 18M42 20l4 10M52 23l4 11"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/** Símbolo do Belly: as fontes do cartaz e dos números não o têm. */
export function BellySign() {
  return (
    <svg viewBox="0 0 20 25" role="img" aria-label="Bellys" className="op-belly">
      <path
        d="M5 4v17M2 4h8c8 0 8 8 0 8H5h6c9 0 8 9 0 9H2M8 1v23M11 1v23"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}
