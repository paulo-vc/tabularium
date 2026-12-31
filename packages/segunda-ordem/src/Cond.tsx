/* Pôr, tirar e ver condições. */
import { useState } from 'react';
import { AT, type Ak } from './base';
import { COND, cdD, enfr, naoAge, nomeC, pedeA, poeCn, viraRod } from './dados-cond';
import { nAt, type F } from './tipos';
import { Esc, IB, Mod, Ps, useApp } from './ui';
const GR = ['Corpo', 'Mente', 'Sentidos', 'Saúde'];
/** As condições ligadas, em etiquetas. */
export function Chips({ f, on }: { f: F; on: () => void }) {
  const n = f.con.length + (f.pav ? 1 : 0);
  return n ? (
    <div className="cnd">
      {f.pav && (
        <button type="button" onClick={on}>
          Pavor
        </button>
      )}
      {f.con.map((q, i) => (
        <button type="button" key={i} onClick={on}>
          {nomeC(q)}
          {q.r > 0 && <small>{q.r} rod.</small>}
        </button>
      ))}
    </div>
  ) : null;
}
export function Condi() {
  const { f: f0, up, toast } = useApp(),
    f = f0!,
    [r, setR] = useState(0),
    [v, setV] = useState<string | null>(null),
    [a, setA] = useState<Ak>('f'),
    na = naoAge(f),
    poe = (k: string) => {
      up(
        'condição',
        (x) => ({ ...x, con: poeCn(x.con, { k, r, ...(pedeA(k) ? { a } : {}) }) }) as F,
      );
      setV(null);
    },
    tira = (i: number) =>
      up('condição', (x) => ({ ...x, con: x.con.filter((_, j) => j !== i) }) as F);
  return (
    <Mod
      t="Condições"
      w={760}
      foot={
        f.con.length > 0 ? (
          <>
            <button className="b" onClick={() => up('condições', (x) => ({ ...x, con: [] }) as F)}>
              Tirar todas
            </button>
            <button
              className="b p"
              onClick={() => {
                const z = viraRod(f);
                up('rodada', (x) => viraRodCom(x, z.f));
                toast(z.av[0] ?? 'Uma rodada a menos');
              }}
            >
              Passar uma rodada
            </button>
          </>
        ) : undefined
      }
    >
      <div className="grid gap-4">
        {f.con.length > 0 || f.pav ? (
          <div className="cnl">
            {f.pav && (
              <div>
                <b>Dado de pavor</b>
                <p>Um d6 a mais em todo teste. Anula os dados menores que ele.</p>
                <IB
                  n="x"
                  t="Desligar o pavor"
                  s={17}
                  on={() => up('pavor', (x) => ({ ...x, pav: false }) as F)}
                />
              </div>
            )}
            {f.con.map((q, i) => (
              <div key={i}>
                <b>
                  {nomeC(q)}
                  {q.r > 0 && <small>{q.r === 1 ? 'mais 1 rodada' : `mais ${q.r} rodadas`}</small>}
                </b>
                <p>{cdD(q.k)?.x}</p>
                <IB n="x" t={`Tirar ${nomeC(q)}`} s={17} on={() => tira(i)} />
              </div>
            ))}
            {na.length > 0 && <p className="cta ru">{na.join(' e ')}: perde o turno.</p>}
            {AT.some(([k]) => enfr(f, k)) && (
              <p className="di">
                O dado menor já aparece na folha:{' '}
                {AT.filter(([k]) => enfr(f, k))
                  .map(([k]) => nAt(f, k))
                  .join(' e ')}
                .
              </p>
            )}
          </div>
        ) : (
          <p className="di">Nenhuma agora. Toque numa para pôr. A ficha já desconta nos testes.</p>
        )}
        <div className="g2">
          <Ps l="Dura quantas rodadas (0: até o fim da cena)" v={r} b={20} on={setR} />
          {!f.pav && (
            <div>
              <p className="lab">Cena de horror</p>
              <button className="b" onClick={() => up('pavor', (x) => ({ ...x, pav: true }) as F)}>
                Pôr dado de pavor
              </button>
            </div>
          )}
        </div>
        {GR.map((g) => (
          <section key={g}>
            <h3>{g}</h3>
            <div className="opl">
              {COND.filter((c) => c.t === g).map((c) => {
                const on = f.con.some((q) => q.k === c.k);
                return (
                  <button
                    key={c.k}
                    type="button"
                    className={on ? 'on' : ''}
                    aria-pressed={on}
                    onClick={() => {
                      if (pedeA(c.k)) setV(v === c.k ? null : c.k);
                      else if (on && c.k !== 'fatigado') tira(f.con.findIndex((q) => q.k === c.k));
                      else poe(c.k);
                    }}
                  >
                    <b>{c.n}</b>
                    <small>{c.x}</small>
                  </button>
                );
              })}
            </div>
            {v && COND.find((c) => c.k === v)?.t === g && (
              <div className="cx mt-2">
                <Esc
                  l="Qual atributo"
                  o={AT.map(([k]) => [k, nAt(f, k)] as const)}
                  v={a}
                  on={setA}
                />
                <button className="b p jsf" onClick={() => poe(v)}>
                  Pôr
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
    </Mod>
  );
}
const viraRodCom = (x: F, y: F): F => ({ ...x, con: y.con, pv: Math.min(x.pv, y.pv) }) as F;
