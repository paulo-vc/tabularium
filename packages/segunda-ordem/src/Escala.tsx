/* Escala de Perigo das criaturas. Só dá nome e régua: não mexe em número nenhum. */
import { ESC } from './dados-umbral';
import { Info, useApp } from './ui';
export const TabEsc = ({ v = 0 }: { v?: number }) => (
  <div className="nvt">
    {ESC.map((q, i) => (
      <section key={q.n} className={v === i + 1 ? 'on' : ''}>
        <b>{q.r}</b>
        <div>
          <h3>{q.n}</h3>
          <p>{q.x}</p>
          <p className="di">
            <b className="ca">Contra quem.</b> {q.q}
          </p>
          <p className="di">
            <b className="ca">Na mesa.</b> {q.m}
          </p>
        </div>
      </section>
    ))}
  </div>
);
export function Escala({ v, on }: { v: number; on: (n: number) => void }) {
  const { open } = useApp(),
    q = ESC[v - 1];
  return (
    <div>
      <p className="lab">Escala de Perigo, se quiser</p>
      <div className="lin">
        <button
          type="button"
          className={`b s${!v ? ' sel' : ''}`}
          aria-pressed={!v}
          onClick={() => on(0)}
        >
          Sem
        </button>
        {ESC.map((z, i) => (
          <button
            key={z.n}
            type="button"
            className={`b s${v === i + 1 ? ' sel' : ''}`}
            aria-pressed={v === i + 1}
            onClick={() => on(i + 1)}
          >
            {z.r}. {z.n}
          </button>
        ))}
      </div>
      {q ? (
        <div className="cta mt-2">
          <p>{q.x}</p>
          <p className="di">
            {q.q} {q.m}
          </p>
        </div>
      ) : null}
      <button
        type="button"
        className="lk mt-1"
        onClick={() =>
          open(
            <Info t="Escala de Perigo">
              <TabEsc v={v} />
            </Info>,
          )
        }
      >
        Ver a escala inteira
      </button>
    </div>
  );
}
