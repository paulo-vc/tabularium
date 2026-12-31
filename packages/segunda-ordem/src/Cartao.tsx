/* A mesma ficha, em pedaços, para o celular. */
import { AT, relN } from './base';
import {
  naFase,
  atT,
  carga,
  corF,
  ehImp,
  etiq,
  nomeEn,
  nAt,
  perDe,
  perK,
  type C,
  type F,
  type Hx,
  type S,
} from './tipos';
import { Dado, Etq, IB, Ic, Pn, Ric, useApp } from './ui';
import { Loja } from './PaginaDaLoja';
import { VerItem } from './Item';
import { Cena } from './Jogo';
import { Vital } from './Vital';
import { Impeto, Rolar, Zerou } from './Rolar';
import { MarcasM } from './Marcas';
import { Chips, Condi } from './Cond';
import { Conjura, Selo } from './Rit';
import { Ih } from './Simb';
import { veste } from './mini';
/** Bônus da arma escrito como RA+3. */
export const bonusDe = (x: string) => {
  const m = x.match(/R[AB]\s*\+\s*(\d+)/);
  return m ? Number(m[1]) : null;
};
export const usaBar =
  (h: Hx, i: number) =>
  (z: F): F => ({
    ...z,
    hab: z.hab.map((q) =>
      q.id === h.id && q.bar ? { ...q, bar: { ...q.bar, v: q.bar.v === i ? i - 1 : i } } : q,
    ),
  });
export function Cartao({ f }: { f: F }) {
  const { up, edita, open } = useApp(),
    s = f.t === 'a' ? (f as S) : null,
    c = f.t === 'c' ? (f as C) : null,
    L = perDe(f),
    arm = c ? c.rd : f.pa;
  return (
    <div className="cts">
      <section
        className={`topo tv${f.vis.l}`}
        style={{ ['--ku' as string]: `url(${veste(f).u})` }}
        onClick={() => edita('id')}
      >
        {f.img.u && (
          <img src={f.img.u} alt="" style={f.img.es ? { transform: 'scaleX(-1)' } : undefined} />
        )}
        <div>
          <h1
            style={((n) =>
              n > 9 ? { fontSize: `${Math.max(1.5, 24 / n).toFixed(2)}rem` } : undefined)(
              Math.max(...(f.nome || '').split(' ').map((q) => q.length)),
            )}
          >
            {f.nome || 'Sem nome'}
          </h1>
          <p>
            <Etq v={2}>{s ? s.perf : c!.cat}</Etq>
            <span>{s ? s.voc || s.ocup : c!.ele}</span>
            {f.nv > 0 && <span>Nível {f.nv}</span>}
          </p>
        </div>
      </section>
      <Vital k="pv" />
      {c && c.fas.length > 1 && (
        <div className="lin fsm" role="group" aria-label="Fase do chefe">
          {c.fas.map((q, i) => (
            <button
              key={i}
              className={`b s${i === c.fn ? ' sel' : ''}`}
              aria-pressed={i === c.fn}
              onClick={() => up('fase', (x) => (x.t === 'c' ? naFase(x, i) : x))}
            >
              Fase {i + 1}
              <small>
                PV {q.pv}
                {q.d ? `, +d${q.d}` : ''}
              </small>
            </button>
          ))}
        </div>
      )}
      <Vital k="pd" />
      {arm > 0 && (
        <p>
          <b className="ca">
            {c ? 'Redução de dano' : 'Armadura'} {arm}
          </b>
          , {c ? 'tira de todo dano' : 'gaste 1 para tirar 10 do dano'}
        </p>
      )}
      <div className="lin">
        <button
          className={`b s${f.pav ? ' sel' : ''}`}
          onClick={() => up('pavor', (x) => ({ ...x, pav: !x.pav }))}
        >
          Pavor {f.pav ? 'ligado' : 'desligado'}
        </button>
        <button className="b s" onClick={() => open(<Condi />)}>
          Condições
        </button>
        <button className="b s" onClick={() => open(<Cena />)}>
          Cena e descanso
        </button>
        {f.pv === 0 && (
          <button className="b s p" onClick={() => open(<Zerou k="pv" />)}>
            Testar Vigor
          </button>
        )}
        {f.pdM > 0 && f.pd === 0 && (
          <button className="b s p" onClick={() => open(<Zerou k="pd" />)}>
            Testar Disciplina
          </button>
        )}
      </div>
      <Chips f={f} on={() => open(<Condi />)} />
      <div className="ats">
        {AT.map(([k]) => (
          <button key={k} onClick={() => open(<Rolar at={k} />)}>
            <Dado d={atT(f, k)} s={58} />
            <b>{nAt(f, k)}</b>
            {f.tmp[k] !== 0 && <small>{f.tmp[k] > 0 ? `+${f.tmp[k]}` : f.tmp[k]}</small>}
          </button>
        ))}
      </div>
      <Pn
        t="Perícias"
        v={0}
        end={
          <button className="b s mud" onClick={() => edita('per')}>
            Mudar
          </button>
        }
      >
        <div className="prs">
          {AT.map(([a]) => {
            const q = L.filter((p) => p.a === a);
            return q.length ? (
              <div key={a}>
                <h3>
                  {nAt(f, a)}
                  <Dado d={atT(f, a)} s={20} />
                </h3>
                {q.map((p) => (
                  <button
                    key={p.k}
                    className={p.d > 4 ? 'tr' : ''}
                    onClick={() => open(<Rolar p={p.k} />)}
                  >
                    <span>
                      <Ic k={p.k} s={18} />
                      {p.n}
                    </span>
                    <Dado d={p.d} s={30} />
                  </button>
                ))}
              </div>
            ) : null;
          })}
        </div>
      </Pn>
      {c && c.ac.length > 0 && (
        <Pn
          t="Ações"
          v={3}
          end={
            <button className="b s mud" onClick={() => edita('ac')}>
              Mudar
            </button>
          }
        >
          <div className="grid gap-3">
            {c.ac.map((q) => {
              const k = q.t ? perK(c, q.t) : null;
              return (
                <div key={q.id} className="hb">
                  <h3>
                    {q.n}
                    {k && (
                      <button
                        className="b s"
                        onClick={() => open(<Rolar p={q.t} nome={q.n} bonus={bonusDe(q.x) ?? 0} />)}
                      >
                        <Dado d={k.d} s={22} />
                        <Dado d={atT(c, k.a)} s={18} />
                        {k.n}
                      </button>
                    )}
                  </h3>
                  <div className="ric">
                    <Ric t={q.x} />
                  </div>
                </div>
              );
            })}
          </div>
        </Pn>
      )}
      <Pn
        t="Habilidades"
        v={1}
        end={
          <button className="b s mud" onClick={() => edita('hab')}>
            Mudar
          </button>
        }
      >
        <div className="grid gap-4">
          {f.hab.map((h) => (
            <div key={h.id} className={`hb${h.un ? ' un' : ''}`}>
              <h3>
                <Ih n={h.n} s={26} />
                {h.n}
                {etiq(h) && <small>{etiq(h)}</small>}
                {ehImp(h) ? (
                  <span className="impb mi">
                    {Array.from({ length: f.impM }, (_, i) => (
                      <button
                        key={i}
                        className={i < f.imp ? 'on' : ''}
                        aria-label={`Espaço ${i + 1}`}
                        onClick={() =>
                          up('ímpeto', (x) => ({ ...x, imp: x.imp === i + 1 ? i : i + 1 }))
                        }
                      />
                    ))}
                    <button className="lk" onClick={() => open(<Impeto />)}>
                      Gastar
                    </button>
                  </span>
                ) : (
                  h.bar && (
                    <span className="impb mi">
                      {Array.from({ length: h.bar.m }, (_, i) => (
                        <button
                          key={i}
                          className={i < h.bar!.v ? 'on' : ''}
                          aria-label={`Espaço ${i + 1}`}
                          onClick={() => up(h.n, usaBar(h, i + 1))}
                        />
                      ))}
                    </span>
                  )
                )}
              </h3>
              <div className="ric">
                <Ric t={h.x} />
              </div>
              {h.og && <p className="di">{h.og}</p>}
            </div>
          ))}
          {!f.hab.length && <p className="di">Nenhuma ainda.</p>}
        </div>
      </Pn>
      {f.rit.length > 0 && (
        <Pn
          t="Rituais"
          v={2}
          end={
            <button className="b s mud" onClick={() => edita('rit')}>
              Mudar
            </button>
          }
        >
          <div className="grid gap-3">
            {f.rit.map((r) => (
              <button key={r.id} className="rtb" onClick={() => open(<Conjura id={r.id} />)}>
                <Selo e={r.e} s={44} />
                <span>
                  <b>{r.n || 'Ritual'}</b>
                  <small>
                    {r.e}, {r.c}º círculo, {r.pd} PD
                  </small>
                </span>
              </button>
            ))}
          </div>
        </Pn>
      )}
      {c && (c.desc || c.est.some(Boolean) || c.en) && (
        <Pn t="Como age" v={3}>
          <div className="ric">
            {c.desc && <p>{c.desc}</p>}
            {c.est.map(
              (q, i) =>
                q && (
                  <p key={i}>
                    <b>Rodada {i + 1}.</b> {q}
                  </p>
                ),
            )}
            {c.en && (
              <>
                <h3>{nomeEn(c)}</h3>
                <Ric t={c.en} />
              </>
            )}
          </div>
        </Pn>
      )}
      {c && (c.tat.length > 0 || c.eqp.length > 0) && (
        <Pn
          t="Táticas"
          v={2}
          end={
            <button className="b s mud" onClick={() => edita('est')}>
              Mudar
            </button>
          }
        >
          <div className="ric">
            {c.tat.map((q) => (
              <p key={q.id}>
                <b>{q.n}.</b> <Ric t={q.x} />
              </p>
            ))}
            {c.eqp.length > 0 && <h3>O que funciona contra ela</h3>}
            {c.eqp.map((q) => (
              <p key={q.id}>
                <b>{q.n}.</b> <Ric t={q.x} />
              </p>
            ))}
          </div>
        </Pn>
      )}
      {(s || f.it.length > 0) && (
        <Pn
          t="Itens"
          v={2}
          end={
            <>
              {f.pc > 0 && <span>{f.pc} moedas</span>}
              <span className={carga(f) > f.cap ? 'ca' : ''}>
                {carga(f)} de {f.cap}
              </span>
              <button className="b s mud" onClick={() => open(<Loja />)}>
                Loja
              </button>
              <button className="b s mud" onClick={() => edita('itens')}>
                Mudar
              </button>
            </>
          }
        >
          {f.it.length ? (
            <ul className="its">
              {f.it.map((q) => {
                const b = bonusDe(q.x);
                return (
                  <li key={q.id}>
                    {q.u ? <img src={q.u} alt="" /> : q.el ? <Selo e={q.el} s={40} /> : null}
                    <button className="itv" onClick={() => open(<VerItem q={q} />)}>
                      {q.n}
                      {q.x && <small>{q.x.replace(/\*/g, '').replace(/\[(\d+)\]/g, 'd$1')}</small>}
                      {q.cu && <small className="cob">Cobra: {q.cu}</small>}
                    </button>
                    {b !== null && (
                      <button
                        className="b s"
                        onClick={() =>
                          open(
                            <Rolar
                              p={/fogo|distância/.test(q.x) ? 'pont' : 'luta'}
                              nome={q.n}
                              bonus={b}
                            />,
                          )
                        }
                      >
                        Atacar
                      </button>
                    )}
                    <b>{q.e}</b>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="di">Mochila vazia.</p>
          )}
        </Pn>
      )}
      {(s || f.rel.length > 0) && (
        <Pn
          t="Relações"
          v={3}
          end={
            <button className="b s mud" onClick={() => edita('costas')}>
              Mudar
            </button>
          }
        >
          <div className="grid gap-3">
            {[...f.rel]
              .sort((a, b) => Number(!!a.cq) - Number(!!b.cq))
              .map((q) => (
                <div key={q.id} className={`rl${q.u ? ' ft' : ''}${q.g < 0 ? ' ruim' : ''}`}>
                  {q.u && <img src={q.u} alt="" />}
                  <b>{q.n}</b>
                  <span className="ls">
                    {[0, 1, 2].map((i) => (
                      <i key={i} className={i < Math.abs(q.g) ? 'on' : ''} />
                    ))}
                  </span>
                  <small>
                    {relN(q.g)}
                    {q.cq ? ', conquistado' : ''}
                    {q.us ? ', já usou' : ''}
                  </small>
                  <p>{q.x}</p>
                </div>
              ))}
            {!f.rel.length && <p className="di">Ninguém ainda.</p>}
          </div>
        </Pn>
      )}
      {(f.les.length > 0 || f.tra.length > 0) && (
        <Pn
          t="Lesões e traumas"
          v={0}
          end={
            <button className="b s mud" onClick={() => open(<MarcasM />)}>
              Mudar
            </button>
          }
        >
          <div className="ric">
            {f.les.map((q, i) => (
              <p key={i}>
                <b>Lesão.</b> {q}
              </p>
            ))}
            {f.tra.map((q, i) => (
              <p key={i}>
                <b>Trauma.</b> {q}
              </p>
            ))}
          </div>
        </Pn>
      )}
      {(f.hist || f.resumo || f.secX) && (
        <Pn
          t="História"
          v={1}
          end={<IB n="lapis" t="Editar história" on={() => edita('costas')} />}
        >
          <div className="ric">
            {f.resumo && (
              <p>
                <b>{f.resumo}</b>
              </p>
            )}
            <Ric t={f.hist} />
            {f.secT && <h3>{f.secT}</h3>}
            {f.secX && <Ric t={f.secX} />}
            {f.secL.filter(Boolean).map((q, i) => (
              <p key={i}>{q}</p>
            ))}
          </div>
        </Pn>
      )}
      <p className="hide">{corF(f)}</p>
    </div>
  );
}
