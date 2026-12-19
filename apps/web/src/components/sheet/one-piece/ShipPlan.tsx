import type { ShipBuild } from '@tabula/domain';

const times = <T,>(count: number, draw: (index: number) => T): T[] =>
  Array.from({ length: count }, (_, index) => draw(index));
const r = (value: number) => value.toFixed(1);

/** A linha do convés e a do fundo do casco. */
const deck = (x: number) => {
  const t = (x - 300) / 580;
  return 268 + 26 * Math.sin(Math.PI * t) + (t > 0.72 ? -(t - 0.72) * 150 : 0);
};
const keel = (x: number) => 372 - 70 * Math.abs((2 * (x - 300)) / 580 - 1) ** 3.2;
const trace = (y: (x: number) => number, from: number, to: number) =>
  `M${times(41, (i) => {
    const x = from + ((to - from) * i) / 40;
    return `${r(x)} ${r(y(x))}`;
  }).join('L')}`;

/** De 1 a 4 mastros: lugar de cada um e quanto as velas crescem na largura e na altura. */
const RIGS = [
  [[560, 1.05, 1.05]],
  [
    [482, 1, 1],
    [698, 0.81, 0.81],
  ],
  [
    [420, 0.6, 0.92],
    [565, 0.66, 1.02],
    [705, 0.56, 0.8],
  ],
  [
    [400, 0.47, 0.86],
    [512, 0.5, 1.02],
    [622, 0.48, 0.92],
    [726, 0.42, 0.76],
  ],
] as const;

function Sail({ x, y, top, height, foot }: Record<'x' | 'y' | 'top' | 'height' | 'foot', number>) {
  return (
    <>
      <path
        d={`M${r(x - top)} ${r(y)}H${r(x + top)}Q${r(x + foot + 7)} ${r(y + height / 2)} ${r(x + foot)} ${r(y + height)}Q${x} ${r(y + height - 13)} ${r(x - foot)} ${r(y + height)}Q${r(x - foot - 7)} ${r(y + height / 2)} ${r(x - top)} ${r(y)}Z`}
      />
      {times(7, (i) => {
        const at = ((i + 1) / 8) * 2 - 1;
        return (
          <path
            key={i}
            className="op-fio"
            d={`M${r(x + top * at)} ${r(y)}L${r(x + foot * at)} ${r(y + height - 6.6 * (1 - at * at))}`}
          />
        );
      })}
    </>
  );
}

function Callout({
  from: [x, y],
  to: [left, top],
  label,
  value,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  label: string;
  value: string;
}) {
  // À esquerda do ponto, o texto termina na linha; à direita, começa nela.
  const side = left < x ? -1 : 1;
  const anchor = side < 0 ? 'end' : 'start';
  return (
    <g>
      <path className="op-guia" d={`M${r(x)} ${r(y)}L${left} ${top}H${left + 12 * side}`} />
      <circle className="op-guia" cx={r(x)} cy={r(y)} r="2.5" />
      <text className="op-guia-nome" x={left + 18 * side} y={top - 5} textAnchor={anchor}>
        {label}
      </text>
      <text x={left + 18 * side} y={top + 14} textAnchor={anchor}>
        {value}
      </text>
    </g>
  );
}

/** Navio em planta, só em traço: casco, balizas, velas e cabos. `specs` são as legendas. */
export function ShipPlan({
  build,
  specs,
}: {
  build: ShipBuild;
  specs: Record<'sails' | 'masts' | 'rudder' | 'decks' | 'wood' | 'cannons', string>;
}) {
  const rig = (RIGS[Math.max(1, Math.min(RIGS.length, build.masts)) - 1] ?? RIGS[1]).map(
    ([x, width, height]) => {
      const main = 225 - 128 * height;
      const upper = main - 68 * height;
      return { x, width, height, main, upper, top: upper - 12 };
    },
  );
  const first = rig[0];
  const last = rig.at(-1);
  if (!first || !last) return null;
  const ports = Math.min(8, build.cannons);
  const port = (i: number) => (ports === 1 ? 564 : 440 + (i * 248) / (ports - 1));
  const lastPort = port(ports - 1);
  return (
    <svg viewBox="0 0 1180 420" aria-hidden>
      {times(7, (i) => (
        <path key={i} className="op-agua" d={`M${150 + i * 26} ${346 + i * 11}H${1030 - i * 26}`} />
      ))}
      <g strokeWidth="1.8">
        <path d={`${trace(deck, 300, 880)}L880 190H800M300 268Q318 340 372 ${r(keel(372))}`} />
        <path d={`${trace(keel, 372, 838)}L880 190`} />
      </g>
      <path d={trace((x) => deck(x) + 16, 306, 872)} />
      <path d={trace((x) => deck(x) + 22, 308, 870)} />
      <path className="op-fio" d={trace((x) => deck(x) + 46, 322, 856)} />
      <path className="op-fio" d={trace((x) => deck(x) + 62, 334, 846)} />
      {times(24, (i) => {
        const x = 352 + i * 21;
        return <path key={i} className="op-fio" d={`M${x} ${r(deck(x))}V${r(keel(x))}`} />;
      })}
      {times(ports, (i) => (
        <path
          key={i}
          className="op-portinhola"
          d={`M${r(port(i))} ${r(deck(port(i)) + 28)}h15v12h-15z`}
        />
      ))}
      <path d="M300 268L176 206M300 276L188 212" strokeWidth="1.6" />
      <path d="M872 262h16v88h-30l-8-20M800 190V232M812 200h14v16h-14zM836 200h14v16h-14zM800 190q0-10 8-10h70" />

      {rig.map(({ x, width, height, main, upper, top }) => (
        <g key={x}>
          <path d={`M${x - 2} ${r(deck(x - 2))}V${r(top)}M${x + 2} ${r(deck(x + 2))}V${r(top)}`} />
          <Sail x={x} y={main} top={96 * width} height={128 * height} foot={112 * width} />
          <Sail x={x} y={upper} top={56 * width} height={48 * height} foot={70 * width} />
          {times(7, (i) => (
            <path
              key={i}
              className="op-fio"
              d={`M${x} ${r(main)}L${r(x - 34 + (i * 68) / 6)} ${r(deck(x) - 1)}`}
            />
          ))}
        </g>
      ))}
      {/* Cabos entre a proa, os mastros e a popa; a bujarrona e a bandeira. */}
      <path
        className="op-fio"
        d={`M${first.x} ${r(first.top + 2)}L176 206M${first.x} ${r(first.main)}L232 234M${rig
          .map(({ x, top }) => `${x} ${r(top + 2)}`)
          .join('L')}L878 188`}
      />
      <path
        d={`M182 202L${first.x - 16} ${r(first.top + 26)}Q${r(262 + (first.x - 278) * 0.68)} 160 262 246Z`}
      />
      <path d={`M${first.x} ${r(first.top)}q18-9 34 0t32 0v20q-16 8-32 0t-34 0`} />

      <Callout
        from={[first.x - 90 * first.width, first.main + 16]}
        to={[300, 70]}
        label="Velas"
        value={specs.sails}
      />
      <Callout
        from={[last.x + 2, last.top + 34]}
        to={[830, 56]}
        label="Mastros"
        value={specs.masts}
      />
      <Callout from={[884, 330]} to={[946, 348]} label="Leme" value={specs.rudder} />
      <Callout from={[842, 190]} to={[946, 150]} label="Deques" value={specs.decks} />
      <Callout from={[404, 330]} to={[256, 362]} label="Madeira" value={specs.wood} />
      {ports > 0 && (
        <Callout
          from={[lastPort + 8, deck(lastPort) + 29]}
          to={[946, 252]}
          label="Canhões"
          value={specs.cannons}
        />
      )}
    </svg>
  );
}
