/* A faixa de PV e PD embaixo da folha, e o que acontece entre uma cena e outra. */
import { loja } from './loja';
import { useState } from 'react';
import { AT, relN } from './base';
import { atT, fimCena, descansa, nAt, type F, type S } from './tipos';
import { Dado, IB, Mod, useApp } from './ui';
import { Usar, Vital, temUso } from './Vital';
import { Descanso } from './Descanso';
import { MarcasM } from './Marcas';
import { Chips, Condi } from './Cond';
export function Barras({ some }: { some: () => void }) {
  const { f: f0, open } = useApp(),
    f = f0!;
  return (
    <section className="fxv" aria-label="PV e PD">
      <Vital k="pv" />
      <Vital k="pd" />
      <div className="fxa">
        {temUso(f) && (
          <button className="b s" onClick={() => open(<Usar />)}>
            Usar
          </button>
        )}
        <button className={`b s${f.con.length ? ' sel' : ''}`} onClick={() => open(<Condi />)}>
          Condições
        </button>
        <button className="b s" onClick={() => open(<Cena />)}>
          Cena
        </button>
        <IB n="x" s={15} t="Esconder a faixa" on={some} />
      </div>
      <Chips f={f} on={() => open(<Condi />)} />
    </section>
  );
}
/** Pavor, passos, relações, fim da cena e descanso. */
export function Cena() {
  const { f: f0, up, open, close, toast } = useApp(),
    f = f0!,
    s = f.t === 'a' ? (f as S) : null,
    rl = s ? s.rel.filter((q) => q.g > 0) : [];
  return (
    <Mod t="Cena" w={620}>
      <div className="grid gap-4">
        <div className="opl um">
          <button
            onClick={() => {
              up('fim da cena', fimCena);
              close();
              toast('Cena encerrada');
            }}
          >
            <b>Fim da cena</b>
            <small>
              Para quando a história muda de lugar ou de momento. Esvazia ímpeto e marcadores, tira
              o pavor e as condições, e devolve os atributos ao normal. PV e PD ficam como estão.
            </small>
          </button>
          <button
            onClick={() => {
              up('descanso', (x) => ({ ...descansa(x), pv: x.pvM, pd: x.pdM }));
              close();
              toast('PV e PD cheios');
            }}
          >
            <b>Encher tudo</b>
            <small>Atalho: faz o fim da cena e enche PV e PD.</small>
          </button>
          {s && (
            <button onClick={() => open(<Descanso />)}>
              <b>Descanso</b>
              <small>
                Escolha as ações: dormir, relaxar, comer, treinar, cuidar de alguém. A ficha rola o
                que você recupera.
              </small>
            </button>
          )}
          {s && (
            <button
              onClick={() => {
                up('missão', (x) => ({ ...x, rel: x.rel.map((q) => ({ ...q, us: false })) }));
                close();
                toast('Relações liberadas');
              }}
            >
              <b>Nova missão</b>
              <small>Cada relação ajuda uma vez por missão. Aqui, todas voltam a valer.</small>
            </button>
          )}
        </div>
        <div className="lin">
          <button className="b" onClick={() => open(<MarcasM />)}>
            Lesões e traumas{f.les.length + f.tra.length ? ` (${f.les.length + f.tra.length})` : ''}
          </button>
          <button
            className={`b${f.pav ? ' sel' : ''}`}
            aria-pressed={f.pav}
            onClick={() => up('pavor', (x) => ({ ...x, pav: !x.pav }))}
          >
            Pavor {f.pav ? 'ligado' : 'desligado'}
          </button>
          {f.pa > 0 && (
            <button
              className="b"
              onClick={() => {
                up('armadura', (x) => ({ ...x, pa: x.pa - 1 }));
                toast('Tire 10 do dano que você levou');
              }}
            >
              Gastar armadura ({f.pa})
            </button>
          )}
        </div>
        <div>
          <p className="lab">Passos até o fim da cena</p>
          <div className="jga">
            {AT.map(([k]) => (
              <div key={k}>
                <Dado d={atT(f, k)} s={42} />
                <b>{nAt(f, k)}</b>
                <span>
                  <button
                    aria-label={`${nAt(f, k)}: um passo a menos`}
                    onClick={() =>
                      up('passo', (x) => ({
                        ...x,
                        tmp: { ...x.tmp, [k]: Math.max(-4, x.tmp[k] - 1) },
                      }))
                    }
                  >
                    −
                  </button>
                  <small>{f.tmp[k] > 0 ? `+${f.tmp[k]}` : f.tmp[k]}</small>
                  <button
                    aria-label={`${nAt(f, k)}: um passo a mais`}
                    onClick={() =>
                      up('passo', (x) => ({
                        ...x,
                        tmp: { ...x.tmp, [k]: Math.min(4, x.tmp[k] + 1) },
                      }))
                    }
                  >
                    +
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
        {rl.length > 0 && (
          <div className="jgr">
            <p className="lab">Relações usadas</p>
            {rl.map((q) => (
              <button
                key={q.id}
                className={q.us ? 'us' : ''}
                aria-pressed={q.us}
                title={relN(q.g)}
                onClick={() =>
                  up(
                    'relação',
                    (x) =>
                      ({
                        ...x,
                        rel: x.rel.map((z) => (z.id === q.id ? { ...z, us: !z.us } : z)),
                      }) as F,
                  )
                }
              >
                {q.u ? <img src={q.u} alt="" /> : <i>{(q.n || '?')[0]}</i>}
                <span>
                  {q.n || 'Sem nome'}
                  <small>{q.us ? 'já usou' : `soma d${[4, 6, 8, 12][q.g]}`}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Mod>
  );
}
/** Se a faixa aparece. Fica guardado neste aparelho. */
export const useBarra = () => {
  const [v, setV] = useState(() => {
    try {
      return loja.getItem('op2:barra') !== '0';
    } catch {
      return true;
    }
  });
  return [
    v,
    (n: boolean) => {
      setV(n);
      try {
        loja.setItem('op2:barra', n ? '1' : '0');
      } catch {
        /**/
      }
    },
  ] as const;
};
