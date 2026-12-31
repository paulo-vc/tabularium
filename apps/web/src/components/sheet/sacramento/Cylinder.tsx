import { useState } from 'react';
import { COUNTS, type Count } from './book';

const SHAPES: Readonly<Record<Count, readonly string[]>> = {
  bala: ['M7 40V17Q7 8 12 2Q17 8 17 17V40Z', 'M7 18H17'],
  flecha: ['M12 2L17 11H13.2V31H10.8V11H7Z', 'M12 28L18 33V41L12 36L6 41V33Z'],
  pedra: ['M4 25Q3 15 11 13Q20 12 21 22Q21 32 12 32Q5 32 4 25Z'],
  lamina: ['M10 4H13.5V41H10Z', 'M13.5 6Q21 3 22 1Q24 12 22 21Q19 17 13.5 16Z'],
};
const turnOf = (index: number, count: number) => (index / count) * 2 * Math.PI - Math.PI / 2;

/** O tambor do revólver, que gira a cada tiro, ou a fila de balas, flechas e pedras. */
export function Cylinder({
  count,
  load,
  onToggle,
}: {
  count: Count;
  load: readonly boolean[];
  onToggle: (index: number) => void;
}) {
  const full = load.filter(Boolean).length;
  // Gira um lugar por tiro; recarregar volta.
  const [turn, setTurn] = useState({ full, angle: 0 });
  const total = load.length;
  if (turn.full !== full) {
    setTurn({
      full,
      angle: full === total ? 0 : turn.angle - (full < turn.full ? 360 / total : 0),
    });
  }
  const { name } = COUNTS[count];
  if (count !== 'bala' || total > 7) {
    return (
      <div className="pente" style={{ gridTemplateColumns: `repeat(${total < 3 ? 2 : 5}, 1fr)` }}>
        {load.map((on, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={on}
            aria-label={`${name} ${index + 1}: ${on ? 'disponível' : 'gasta'}`}
            onClick={() => onToggle(index)}
          >
            <svg viewBox="0 0 26 42" aria-hidden>
              {SHAPES[count].map((path) => (
                <path
                  key={path}
                  d={path}
                  fill={on ? (count === 'bala' ? '#c8963e' : '#1c130c') : 'none'}
                  stroke={on ? '#4a310c' : '#8d7048'}
                  strokeWidth={1.6}
                />
              ))}
            </svg>
          </button>
        ))}
      </div>
    );
  }
  const radius = total < 2 ? 0 : total < 4 ? 34 : 44;
  return (
    <svg className="cl" viewBox="-6 -6 162 162" role="group" aria-label="Tambor">
      <g className="g" style={{ transform: `rotate(${turn.angle}deg)` }}>
        <circle cx="75" cy="75" r="72" fill="#2b2723" stroke="#0b0a09" strokeWidth="3" />
        <circle cx="75" cy="75" r="66" fill="none" stroke="#6b6257" strokeWidth="1.5" />
        {total > 2 && (
          <>
            {load.map((_, index) => {
              const at = turnOf(index + 0.5, total);
              return (
                <circle
                  key={index}
                  cx={75 + Math.cos(at) * 74}
                  cy={75 + Math.sin(at) * 74}
                  r="9"
                  fill="#c9b48a"
                  stroke="#0b0a09"
                  strokeWidth="2"
                />
              );
            })}
            <circle cx="75" cy="75" r="11" fill="#4b443c" stroke="#0b0a09" strokeWidth="2" />
            <circle cx="75" cy="75" r="4" fill="#0b0a09" />
          </>
        )}
        {load.map((on, index) => {
          const at = turnOf(index, total);
          const place = { cx: 75 + Math.cos(at) * radius, cy: 75 + Math.sin(at) * radius };
          return (
            <g
              key={index}
              className="cm"
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={`Câmara ${index + 1}: ${on ? 'carregada' : 'vazia'}`}
              onClick={() => onToggle(index)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onToggle(index);
              }}
            >
              <circle {...place} r="17" fill="#070504" stroke="#857660" strokeWidth="2" />
              {on ? (
                <>
                  <circle {...place} r="13.5" fill="#c8963e" stroke="#6e4a14" strokeWidth="1.5" />
                  <circle {...place} r="9.5" fill="none" stroke="#8a621f" />
                  <circle {...place} r="5" fill="#d9b679" stroke="#6e4a14" strokeWidth="1.2" />
                </>
              ) : (
                <circle {...place} r="11" fill="#1d1611" />
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
