/* Guia e nível: o que falta na ficha, a linha dos níveis e a subida. */
import { useState } from 'react';
import { AT, PATN, pat, type Dd } from './base';
import { guia, cresceV } from './guia';
import { atT, nAt, passosA, passosP, perDe, type S } from './tipos';
import { higanP, marcos, sobe1, tetoA, tetoP, vidaN, type Mc } from './dados-nivel';
import { poeH } from './tipos';
import { Lista, PegaPoder, VerTab, tipoN } from './Poder';
import type { Hb } from './base';
import { som } from './som';
import { Dado, IB, Ln, Mod, Ps, Ric, Tg, useApp } from './ui';
const pronto = (s: S): Record<string, boolean> => ({
  id: !!s.nome && !!(s.ocup || s.voc),
  num: passosA(s) > 0,
  per: passosP(s) > 0,
  hab: s.hab.length > 1,
  vida: s.pvM > 0 && s.pdM > 0,
  itens: s.it.length > 0,
  costas: !!(s.hist || s.rel.length),
  img: !!s.img.u,
  vis: s.vis.cor !== '' || s.vis.l !== 1,
});
const falta = (s: S): number[] =>
  Array.from({ length: Math.min(10, s.nv) }, (_, i) => i + 1).filter(
    (n) => n > 1 && !s.pg.includes(n) && marcos(s, n).some((m) => m.k !== 'mel'),
  );
export function ENivel({ vai, comeca }: { vai: (k: string) => void; comeca: () => void }) {
  const { f, up, open } = useApp(),
    s = f as S,
    gs = guia(s.modo, s.nv),
    ok = pronto(s),
    n = gs.filter((q) => ok[q.a]).length,
    ft = falta(s),
    feito = (x: number) =>
      up('nível', (z) => ({
        ...z,
        pg: z.pg.includes(x) ? z.pg.filter((q) => q !== x) : [...z.pg, x],
      })),
    bt = (m: Mc, x: number) =>
      m.k === 'hab' ? (
        <button className="b s" onClick={() => open(<PegaPoder n={x} />)}>
          Escolher habilidade
        </button>
      ) : m.k === 'per' ? (
        <button className="b s" onClick={() => vai('per')}>
          Mudar perícias
        </button>
      ) : m.k === 'atr' ? (
        <button className="b s" onClick={() => vai('num')}>
          Mudar atributos
        </button>
      ) : null;
  return (
    <>
      <section className="cx gni">
        <p>
          <b className="ca">
            {n} de {gs.length}
          </b>{' '}
          partes prontas
        </p>
        <div className="gup" role="img" aria-label={`${n} de ${gs.length}`}>
          {gs.map((q) => (
            <i key={q.a} className={ok[q.a] ? 'on' : ''} />
          ))}
        </div>
        <div className="gck">
          {gs.map((q) => (
            <button
              key={q.a}
              type="button"
              className={ok[q.a] ? 'ok' : ''}
              onClick={() => vai(q.a)}
            >
              <Ln n={ok[q.a] ? 'ok' : q.a} s={19} />
              <b>{q.t}</b>
            </button>
          ))}
        </div>
        <button className="b p gr" onClick={comeca}>
          {n < 2 ? 'Começar o passo a passo' : 'Seguir o passo a passo'}
        </button>
      </section>
      <section className="cx nvc">
        <p className="nvg">
          <b>{s.nv}</b>
          <span>
            Nível {s.nv}
            {s.nv > 0 && s.nv <= 10 && (
              <small>
                {higanP(s)
                  ? `perícias até d${tetoP(s)}`
                  : `${PATN[pat(s.nv)]}, perícias até d${tetoP(s)}`}
              </small>
            )}
          </span>
        </p>
        {s.nv < 10 ? (
          <button className="b p gr" onClick={() => open(<Subir />)}>
            Subir para o nível {s.nv + 1}
          </button>
        ) : (
          <p className="di">Esse é o último nível do playtest.</p>
        )}
        <button className="lk" onClick={() => open(<VerTab s={s} />)}>
          Ver a tabela inteira
        </button>
      </section>
      {ft.length > 0 && (
        <p className="cta">
          Falta escolher coisas{' '}
          {ft.length > 1 ? `dos níveis ${ft.join(', ')}` : `do nível ${ft[0]}`}. Marque quando
          terminar.
        </p>
      )}
      <div className="nvl">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((x) => {
          const tem = x <= s.nv,
            fe = x === 1 || s.pg.includes(x) || !marcos(s, x).some((m) => m.k !== 'mel');
          return (
            <article key={x} className={!tem ? 'fut' : fe ? 'ok' : 'on'}>
              <b>{x}</b>
              <div>
                {marcos(s, x).map((m) => (
                  <p key={m.t}>{m.t}</p>
                ))}
                {tem && !fe && (
                  <div className="lin">
                    {marcos(s, x).map((m, i) => (
                      <span key={i}>{bt(m, x)}</span>
                    ))}
                  </div>
                )}
              </div>
              {tem && x > 1 && (
                <IB
                  n="ok"
                  s={18}
                  t={fe ? `Nível ${x} pronto` : `Marcar o nível ${x} como pronto`}
                  on={() => feito(x)}
                />
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
/** Subir um nível, com tudo na mesma janela. */
export function Subir() {
  const { f, upS, close, toast } = useApp(),
    s = f as S,
    nv = s.nv + 1,
    ms = marcos(s, nv),
    [a0, b0] = vidaN(s),
    L = s.modo === 'livre',
    D6 = !L,
    [hb, setHb] = useState<Hb | null>(null),
    [pv, setPv] = useState(a0),
    per = ms.find((m) => m.k === 'per')?.n ?? 0,
    atr = ms.find((m) => m.k === 'atr')?.n ?? 0,
    [ps, setPs] = useState<Record<string, number>>({}),
    [at, setAt] = useState<string>(''),
    [ch, setCh] = useState(true),
    [pl, setPl] = useState(b0),
    pd = D6 ? 6 - pv : pl,
    us = Object.values(ps).reduce((x, y) => x + y, 0),
    tp = tetoP(s, nv),
    ta = tetoA(s, nv),
    sb = (d: Dd, n: number) => {
      let x = d;
      for (let i = 0; i < n; i++) x = sobe1(x);
      return x;
    },
    hab = ms.some((m) => m.k === 'hab');
  const go = () => {
    som('dado');
    upS('nível', (z) => {
      let y: S = {
        ...z,
        nv,
        per: Object.fromEntries(
          Object.entries(z.per).map(([k, d]) => [k, sb(d, ps[k] ?? 0)]),
        ) as S['per'],
        px: z.px.map((q) => ({ ...q, d: sb(q.d, ps['x_' + q.id] ?? 0) })),
      };
      if (at) y = { ...y, at: { ...y.at, [at]: sobe1(y.at[at as 'f']) } };
      {
        const c = cresceV({ ...y, nv: z.nv }, nv);
        y = { ...c, pvM: c.pvM + pv, pdM: c.pdM + pd };
      }
      const gp = y.pvM - z.pvM,
        gd = y.pdM - z.pdM;
      return {
        ...y,
        pv: ch ? y.pvM : Math.min(y.pvM, z.pv + gp),
        pd: ch ? y.pdM : Math.min(y.pdM, z.pd + gd),
        hab: hb ? [...y.hab, poeH(hb)] : y.hab,
        pg: !hab || hb ? [...new Set([...z.pg, nv])] : z.pg,
      };
    });
    toast(`Nível ${nv}`);
    close();
  };
  return (
    <Mod
      t={`Subir para o nível ${nv}`}
      w={760}
      foot={
        <button className="b p gr" onClick={go}>
          {hab && !hb ? 'Subir e escolher a habilidade depois' : 'Subir de nível'}
        </button>
      }
    >
      <div className="grid gap-5">
        <ul className="nvi">
          {ms.map((m) => (
            <li key={m.t}>
              <Ln
                n={m.k === 'hab' ? 'hab' : m.k === 'per' ? 'per' : m.k === 'atr' ? 'num' : 'prog'}
                s={22}
              />
              {m.t}
            </li>
          ))}
          {!ms.length && <li>Mais PV e PD</li>}
        </ul>
        <section>
          <h3>PV e PD</h3>
          {D6 ? (
            <>
              <p>
                São <b>6 pontos</b> para dividir.
              </p>
              <div className="g2">
                <Ps l="Para PV" v={pv} b={6} on={setPv} />
                <p className="cta">
                  PV vai para <b>{s.pvM + pv}</b>, e PD para <b>{s.pdM + pd}</b>.
                </p>
              </div>
            </>
          ) : (
            <>
              <p>Ficha livre: você escolhe.</p>
              <div className="g2">
                <Ps l="Para PV" v={pv} b={20} on={setPv} />
                <Ps l="Para PD" v={pl} b={20} on={setPl} />
              </div>
            </>
          )}
          <Tg l="Encher PV e PD junto" v={ch} on={setCh} />
        </section>
        {atr > 0 && (
          <section>
            <h3>Um passo de atributo</h3>
            <div className="lin">
              {AT.map(([k]) => {
                const d = s.at[k],
                  no = d >= ta;
                return (
                  <button
                    key={k}
                    className={`b${at === k ? ' sel' : ''}`}
                    disabled={no}
                    aria-pressed={at === k}
                    onClick={() => setAt(at === k ? '' : k)}
                  >
                    <Dado d={atT(s, k)} s={26} />
                    {nAt(s, k)}
                    {at === k && (
                      <>
                        {' '}
                        vira <Dado d={sobe1(d)} s={26} />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {per > 0 && (
          <section>
            <h3>Perícias</h3>
            <p className="cta">
              Você usou <b>{us}</b> de {per} passos. O limite agora é d{tp}.
            </p>
            <div className="nvp2">
              {perDe(s).map((q) => {
                const n = ps[q.k] ?? 0,
                  d = sb(q.d, n);
                return (
                  <div key={q.k} className={n ? 'on' : ''}>
                    <b>{q.n}</b>
                    <button
                      aria-label={`${q.n}: menos`}
                      disabled={!n}
                      onClick={() => setPs({ ...ps, [q.k]: n - 1 })}
                    >
                      −
                    </button>
                    <Dado d={d} s={32} />
                    <button
                      aria-label={`${q.n}: mais`}
                      disabled={us >= per || d >= tp}
                      onClick={() => setPs({ ...ps, [q.k]: n + 1 })}
                    >
                      +
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
        {hab && tipoN({ ...s, nv }, nv) && (
          <section>
            <h3>{ms.find((m) => m.k === 'hab')?.t}</h3>
            <Lista s={s} n={nv} v={hb?.n ?? ''} on={setHb} />
          </section>
        )}
      </div>
    </Mod>
  );
}
/** A explicação de cada parte, sempre à mão no alto da aba. */
export const Dica = ({ x, d }: { x: string; d: string }) => (
  <details className="dcg">
    <summary>
      <Ln n="livro" s={18} />
      Como funciona esta parte
    </summary>
    <div className="ric">
      <Ric t={x} />
    </div>
    <p className="gud">
      <Ln n="hab" s={17} />
      {d}
    </p>
  </details>
);
