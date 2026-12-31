/* O guia para ler, sem abrir ficha. */
import { useState } from 'react';
import { MODELOS, guia } from './guia';
import { Ln, Pn, Ric, Seg, useApp } from './ui';
/** O guia para ler, sem abrir ficha. */
export function Guia() {
  const [k, setK] = useState('ato1'),
    { ir } = useApp(),
    m = MODELOS.find((q) => q.k === k)!;
  return (
    <Pn
      t="Como montar uma ficha"
      v={4}
      end={
        <button className="b s p" onClick={() => ir('criar')}>
          Começar
        </button>
      }
    >
      <Seg
        o={MODELOS.map(
          (q) =>
            [
              q.k,
              q.n.replace('Ídolo de Pedra, ', '').replace('A Noite do ', '').replace('Ficha ', ''),
            ] as const,
        )}
        v={k}
        on={setK}
      />
      <ol className="gui2">
        {guia(m.modo, m.nv).map((q, i) => (
          <li key={q.a}>
            <i>{i + 1}</i>
            <div>
              <h3>{q.t}</h3>
              <div className="ric">
                <Ric t={q.x} />
              </div>
              <p className="gud">
                <Ln n="hab" s={17} />
                {q.d}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Pn>
  );
}
