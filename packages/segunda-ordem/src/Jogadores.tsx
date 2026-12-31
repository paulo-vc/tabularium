/* A tela dos jogadores: só o que eles podem ver. Pode ficar em outra janela, e se atualiza sozinha. */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { agentes } from './gente';
import { type Mesa, type Pt } from './tipos';
import { Rosto, useFoto } from './Rosto';
import { Ln, Pn, Ric, Tg, Tx, cvar, useApp } from './ui';
const JG = { cr: true, rel: false, pis: true, msg: '' };
const estado = (p: Pt) => {
  const q = p.pv / Math.max(1, p.pvM);
  return p.pv <= 0
    ? 'Caiu'
    : q > 0.75
      ? 'Inteira'
      : q > 0.5
        ? 'Machucada'
        : q > 0.25
          ? 'Muito machucada'
          : 'Quase caindo';
};
function Um({ p, vivo }: { p: Pt; vivo?: { pv: number; pvM: number; pd: number; pdM: number } }) {
  const foto = useFoto(p, null),
    q = { ...p, ...vivo };
  return (
    <article className={`jgg${q.pv <= 0 ? ' fora' : ''}`} style={cvar(p.c)}>
      <Rosto i={foto} s={84} />
      <div>
        <b>{p.n}</b>
        {p.cr ? (
          <small>{estado(q)}</small>
        ) : (
          <>
            <span className="jgb">
              <i style={{ width: `${(q.pv / Math.max(1, q.pvM)) * 100}%` }} />
              <em>PV {q.pv}</em>
            </span>
            {q.pdM > 0 && (
              <span className="jgb pd">
                <i style={{ width: `${(q.pd / q.pdM) * 100}%` }} />
                <em>PD {q.pd}</em>
              </span>
            )}
          </>
        )}
        {p.con && !p.cr && <small>{p.con}</small>}
      </div>
    </article>
  );
}
export function TelaJ({ m }: { m: Mesa }) {
  const app = useApp(),
    j = m.jg ?? JG,
    ag = agentes(app),
    cr = m.pt.filter((p) => p.cr),
    ge = m.pt.filter((p) => !p.cr),
    vis = m.lo
      .map((l) => ({
        n: l.n,
        x: [...l.li.filter((q) => q.e).map((q) => q.x), ...l.fe.filter((q) => q.e).map((q) => q.x)],
      }))
      .filter((l) => l.x.length),
    so = m.sol.filter((q) => q.ok);
  const viv = (p: Pt) => {
    const f = ag.find((q) => q.id === p.id)?.f;
    return f ? { pv: f.pv, pvM: f.pvM, pd: f.pd, pdM: f.pdM } : undefined;
  };
  return (
    <div className="jgt">
      {m.cl?.j && [m.cl.v, m.cl.o, m.cl.h].some((q) => q.trim()) && (
        <div className="jcl" style={cvar(m.cl.c)}>
          {[m.cl.v, m.cl.o, m.cl.h]
            .filter((q) => q.trim())
            .map((q, i) => (
              <div key={i}>
                <Ric t={q} />
              </div>
            ))}
        </div>
      )}
      {j.msg.trim() && (
        <div className="mos ric">
          <Ric t={j.msg} />
        </div>
      )}
      {m.pt.length > 0 && <h2>Rodada {m.rod}</h2>}
      {ge.length > 0 && (
        <div className="jgl">
          {ge.map((p) => (
            <Um key={p.id} p={p} vivo={viv(p)} />
          ))}
        </div>
      )}
      {j.cr && cr.length > 0 && (
        <>
          <h2>Contra vocês</h2>
          <div className="jgl">
            {cr.map((p) => (
              <Um key={p.id} p={p} />
            ))}
          </div>
        </>
      )}
      {j.rel && m.rel.length > 0 && (
        <>
          <h2>O tempo corre</h2>
          <div className="jgl">
            {m.rel.map((q) => (
              <article key={q.id} className="jgg">
                <div>
                  <b>{q.n}</b>
                  <span className="jgp">
                    {Array.from({ length: q.m }, (_, i) => (
                      <i key={i} className={i < q.v ? 'on' : ''} />
                    ))}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {j.pis && vis.length + so.length > 0 && (
        <>
          <h2>O que vocês sabem</h2>
          <div className="jgs">
            {[...vis, ...so.map((q) => ({ n: q.n || 'Pista', x: [q.x] }))].map((l, i) => (
              <section key={i}>
                <h3>{l.n || 'Sem nome'}</h3>
                <div className="ric">
                  {l.x.map((x, k) => (
                    <Ric key={k} t={`- ${x}`} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
      {!m.pt.length && !vis.length && !so.length && !j.msg.trim() && !m.cl?.j && (
        <p className="vaz">Nada para mostrar ainda.</p>
      )}
    </div>
  );
}
/** A mesma tela em outra janela, que acompanha a mesa enquanto o Mestre joga. */
function Janela({ w, fim }: { w: Window; fim: () => void }) {
  const { mesa } = useApp(),
    [onde, setOnde] = useState<HTMLElement | null>(null);
  useEffect(() => {
    w.document.title = 'Tela dos jogadores';
    document
      .querySelectorAll('style, link[rel="stylesheet"]')
      .forEach((q) => w.document.head.append(w.document.importNode(q, true)));
    const d = w.document.createElement('div');
    d.className = 'so2';
    w.document.body.append(d);
    setOnde(d);
    const i = setInterval(() => w.closed && fim(), 800);
    return () => {
      clearInterval(i);
      w.close();
    };
  }, [w]);
  return onde
    ? createPortal(
        <div className="app" style={cvar('#b83417')}>
          <main className="pag jgw">
            <TelaJ m={mesa} />
          </main>
        </div>,
        onde,
      )
    : null;
}
function Cheia({ fim }: { fim: () => void }) {
  const { mesa } = useApp();
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fim();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  return (
    <div className="jgc" role="dialog" aria-label="Tela dos jogadores">
      <button type="button" className="b s" onClick={fim}>
        Voltar para o mestre
      </button>
      <TelaJ m={mesa} />
    </div>
  );
}
export function Jogadores() {
  const { mesa: m, setMesa, toast } = useApp(),
    [ch, setCh] = useState(false),
    [jn, setJn] = useState<Window | null>(null),
    j = m.jg ?? JG,
    J = (o: Partial<typeof JG>) => setMesa((x) => ({ ...x, jg: { ...(x.jg ?? JG), ...o } })),
    abre = () => {
      let w: Window | null = null;
      try {
        w = window.open('', '', 'width=1100,height=760');
      } catch {
        /**/
      }
      if (w) setJn(w);
      else toast('Aqui não abre outra janela. Use a tela cheia.');
    };
  return (
    <>
      {jn && <Janela w={jn} fim={() => setJn(null)} />}
      {ch && <Cheia fim={() => setCh(false)} />}
      <Pn
        t="Tela dos jogadores"
        v={0}
        end={
          <>
            <button className="b s" onClick={abre}>
              Abrir em outra janela
            </button>
            <button className="b s p" onClick={() => setCh(true)}>
              <Ln n="olho" s={18} />
              Tela cheia
            </button>
          </>
        }
      >
        <p className="di mb-4">
          Mostra só o que eles podem ver: ninguém vê o PV da criatura, nem pista que falta achar. Em
          outra janela, ela se atualiza sozinha. Dá para pôr na TV.
        </p>
        <div className="grid gap-3">
          <Tg
            l="Mostrar as criaturas"
            x="Com o nome e o estado, sem números"
            v={j.cr}
            on={(cr) => J({ cr })}
          />
          <Tg l="Mostrar as pistas achadas" v={j.pis} on={(pis) => J({ pis })} />
          <Tg l="Mostrar os relógios" v={j.rel} on={(rel) => J({ rel })} />
          <Tx
            area
            rows={3}
            aria-label="Recado grande no alto"
            placeholder="Recado grande no alto. Pode deixar vazio"
            v={j.msg}
            on={(msg) => J({ msg })}
            maxLength={600}
          />
        </div>
      </Pn>
      <Pn t="Como eles estão vendo" v={2}>
        <TelaJ m={m} />
      </Pn>
    </>
  );
}
