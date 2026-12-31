/* Escolher o cenário de fundo. */
import { CENAS, GRUPOS, cenaDe } from './cenas';
import type { F, Vis } from './tipos';
export function Cenarios({ f, on }: { f: F; on: (o: Partial<Vis>) => void }) {
  const x = cenaDe(f);
  return (
    <details className="ops cnr">
      <summary>Cenário: {x ? CENAS[x][0] : 'nenhum'}</summary>
      <div className="gal mt-2">
        <p className="di">
          A imagem de fundo da folha. Funciona nas folhas escuras. Trocar aqui tira a sua imagem de
          fundo.
        </p>
        <button
          type="button"
          className={`b${x ? '' : ' sel'}`}
          aria-pressed={!x}
          onClick={() => on({ cen: '-' })}
        >
          Sem cenário
        </button>
        {GRUPOS.map(([g, l]) => (
          <div key={g} className="grid gap-2">
            <h3>{g}</h3>
            <div className="mds">
              {l.map((k) => {
                const [n, d, u] = CENAS[k];
                return (
                  <button
                    key={k}
                    type="button"
                    className={x === k ? 'on' : ''}
                    aria-pressed={x === k}
                    onClick={() => on({ cen: k, fi: '', bg: '', fun: '' })}
                  >
                    <img
                      className={`mnm cni${k === 'vilarejo' || k === 'neve' ? ' cnb' : ''}`}
                      src={u}
                      alt=""
                      loading="lazy"
                    />
                    <b>{n}</b>
                    <small>{d}</small>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
