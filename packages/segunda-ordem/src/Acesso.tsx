/* Desafios de acesso: arrombar, destrancar, hackear, equilibrar-se, escalar, alcançar, sustentar e teste estendido. */
import { useState } from 'react';
import type { Dd } from './base';
import { D, atT, corU, perDe, perK, type Df, type F, type Kd } from './tipos';
import { DFM, PRONT, TDF, nivT, novoDf, reT } from './dados-acesso';
import { todos, type Qm } from './gente';
import { duas, perde, testa } from './teste';
import { rolaT, type Rol } from './Rolar';
import { som } from './som';
import { Dado, Esc, EscD, Fd, IB, Ln, Mod, Pn, Ps, Ric, Tg, Tx, cvar, useApp } from './ui';
export const conta1 = (d: Df) =>
  d.k === 'arr' || d.k === 'esc' || d.k === 'est'
    ? `DT ${d.dt}, meta ${d.mp}`
    : d.k === 'des'
      ? `${d.nd}d${d.dd}, ${d.mt} tentativas`
      : d.k === 'hat'
        ? `${d.nd} dados`
        : d.k === 'has'
          ? `${d.per.length} ${d.per.length > 1 ? 'perguntas' : 'pergunta'}`
          : d.k === 'equ'
            ? `${d.nd} passos`
            : `DT ${d.dt}`;
const Mostra = ({ r, dt }: { r: Rol; dt: number }) => (
  <div className={`res mi ${r.cr ? 'cr' : r.ok ? 'ok' : 'no'}`}>
    <div className="girs">
      {r.d.map((d, i) => (
        <Dado key={i} d={d} s={60} v={r.v[i]} />
      ))}
    </div>
    <p className="rt" role="status">
      <b>{r.cr ? 'Crítico' : r.ok ? 'Passou' : 'Falhou'}</b>
      <span>
        {r.tot} contra {dt}
      </span>
    </p>
  </div>
);
const Meta = ({ v, m, n }: { v: number; m: number; n: string }) => (
  <div className="mta">
    <p>
      <b>{v}</b> de {m} {n}
    </p>
    <div role="img" aria-label={`${v} de ${m}`}>
      <i style={{ width: `${Math.min(100, (v / m) * 100)}%` }} />
    </div>
  </div>
);
const Falh = ({ v, m, n = 'Falhas' }: { v: number; m: number; n?: string }) => (
  <p className="flh">
    <span>{n}</span>
    {Array.from({ length: m }, (_, i) => (
      <i key={i} className={i < v ? 'on' : ''} />
    ))}
  </p>
);
const lp = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
interface Pr {
  d: Df;
  f: F;
  q: Qm;
  M: (o: Partial<Df>, l?: string) => void;
}
function Forca({ d, f, q, M }: Pr) {
  const [r, setR] = useState<Rol | null>(null),
    go = () => {
      const x = testa(f, 'atle', d.dt);
      som('dado');
      setR(x);
      q.g(perde(f, 'pv', 1));
      const g = x.ok ? (x.cr ? duas(x) : x.ra) : 0,
        pt = d.pt + g;
      M({ pt, ...(pt >= d.mp ? { ok: 1 } : {}) }, `${q.n}: ${x.ok ? `+${g}` : 'não moveu'}`);
    };
  return (
    <>
      {r && <Mostra r={r} dt={d.dt} />}
      <Meta v={d.pt} m={d.mp} n="para abrir" />
      <button className="b p gr" disabled={!!d.ok} onClick={go}>
        Forçar: Atletismo, gasta 1 PV
      </button>
    </>
  );
}
function Tranca({ d, f, q, M }: Pr) {
  const [v, setV] = useState<number[]>(d.sen.map(() => Math.ceil(d.dd / 2))),
    [h, setH] = useState<number[][]>([]),
    [ver, setVer] = useState(false),
    T = nivT(perK(f, 'crime').d),
    [us, setUs] = useState(0),
    go = () => {
      som('dado');
      const ok = v.every((x, i) => x === d.sen[i]),
        fa = d.fa + 1;
      setH((l) => [[...v], ...l]);
      setUs(us + 1);
      M(
        { fa, ...(ok ? { ok: 1 } : fa >= d.mt ? { ok: 2 } : {}) },
        `${q.n}: ${v.join(' ')}${ok ? ', abriu' : ''}`,
      );
    };
  const S = (x: number, i: number) =>
    x === d.sen[i]
      ? ['ok', 'exato']
      : x < d.sen[i]
        ? ['sobe', 'mais alto']
        : ['desce', 'mais baixo'];
  return (
    <>
      <div className="trc">
        {v.map((x, i) => (
          <div key={i}>
            <button
              aria-label={`Número ${i + 1}: mais`}
              onClick={() => setV(v.map((z, j) => (j === i ? (z >= d.dd ? 1 : z + 1) : z)))}
            >
              <Ln n="sobe" s={20} />
            </button>
            <Dado d={d.dd} s={64} v={x} />
            <button
              aria-label={`Número ${i + 1}: menos`}
              onClick={() => setV(v.map((z, j) => (j === i ? (z <= 1 ? d.dd : z - 1) : z)))}
            >
              <Ln n="desce" s={20} />
            </button>
          </div>
        ))}
      </div>
      <Falh v={d.fa} m={d.mt} n="Tentativas" />
      <p className="di">
        Com Crime d{perK(f, 'crime').d}, são {T} por ação.{' '}
        {us > 0 && (us % T === 0 ? 'Esta ação acabou.' : `Ainda ${T - (us % T)} nesta ação.`)}
      </p>
      <button className="b p gr" disabled={!!d.ok} onClick={go}>
        Tentar
      </button>
      {h.length > 0 && (
        <table className="tth">
          <tbody>
            {h.map((l, i) => (
              <tr key={i}>
                {l.map((x, j) => {
                  const [ic, tx] = S(x, j);
                  return (
                    <td key={j} className={ic === 'ok' ? 'ok' : ''}>
                      <b>{x}</b>
                      <Ln n={ic} s={16} />
                      <small>{tx}</small>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button className="lk jsf" onClick={() => setVer(!ver)}>
        {ver ? `A senha é ${d.sen.join(' ')}. Esconder` : 'Só para o mestre: ver a senha'}
      </button>
    </>
  );
}
function Hack({ d, f, q, M }: Pr) {
  const mt = atT(f, 'm'),
    O = ([4, 6, 8, 10, 12] as Dd[]).filter((x) => x <= mt),
    T = reT(perK(f, 'tec').d),
    [s, setS] = useState<{ d: Dd; v: number }[]>([]),
    [re, setRe] = useState(T),
    [mau, setMau] = useState<{ d: Dd; v: number } | null>(null),
    u = s[s.length - 1],
    mi = u?.d ?? 4,
    zera = () => {
      setS([]);
      setRe(T);
      setMau(null);
    },
    rola = (x: Dd) => {
      som('dado');
      const v = D(x),
        b = !u || v >= u.v;
      if (!b) {
        setMau({ d: x, v });
        if (!re) M({ fa: d.fa + 1 }, `${q.n}: parou em ${s.length} de ${d.nd}`);
        return;
      }
      setMau(null);
      const n = [...s, { d: x, v }];
      setS(n);
      if (n.length >= d.nd) M({ ok: 1 }, `${q.n}: ${n.map((z) => z.v).join(' ')}, entrou`);
    };
  return (
    <>
      <div className="hsq">
        {Array.from({ length: d.nd }, (_, i) =>
          s[i] ? (
            <Dado key={i} d={s[i].d} s={54} v={s[i].v} />
          ) : i === s.length && mau ? (
            <Dado key={i} d={mau.d} s={54} v={mau.v} c="fr" />
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      {d.ok ? null : mau ? (
        re > 0 ? (
          <>
            <p>
              Caiu {mau.v}, menor que {u?.v}. Dá para rolar de novo {re} {re > 1 ? 'vezes' : 'vez'}.
            </p>
            <button
              className="b p gr"
              onClick={() => {
                setRe(re - 1);
                rola(mau.d);
              }}
            >
              Rolar esse dado de novo
            </button>
          </>
        ) : (
          <>
            <p>
              Caiu {mau.v}, menor que {u?.v}. A sequência se perdeu. Tente de novo na próxima ação.
            </p>
            <button className="b p gr" onClick={zera}>
              Nova tentativa
            </button>
          </>
        )
      ) : (
        <>
          <p>
            {u ? `O próximo precisa ser ${u.v} ou mais.` : 'O primeiro é sempre um d4.'} Você tem{' '}
            {re} {re === 1 ? 'nova rolagem' : 'novas rolagens'}.
          </p>
          <div className="lin">
            {(u ? O.filter((x) => x >= mi) : [4 as Dd]).map((x) => (
              <button key={x} className="b" onClick={() => rola(x)}>
                <Dado d={x} s={26} />
                Rolar d{x}
              </button>
            ))}
          </div>
        </>
      )}
      <Falh v={d.fa} m={Math.max(3, d.fa)} />
    </>
  );
}
function Senha({ d, f, q, M }: Pr) {
  const T = nivT(perK(f, 'intu').d),
    [v, setV] = useState<string[]>(d.per.map(() => '')),
    [c, setC] = useState<boolean[]>(d.per.map(() => false)),
    [er, setEr] = useState(0),
    go = (i: number) => {
      const ok = d.per[i][1].split('|').some((z) => lp(z) === lp(v[i])),
        n = c.map((z, j) => (j === i ? ok : z));
      setC(n);
      if (ok) {
        if (n.every(Boolean)) M({ ok: 1 }, `${q.n}: entrou`);
      } else {
        setEr(er + 1);
        M({ fa: d.fa + 1 }, `${q.n}: errou ${v[i] || 'em branco'}`);
      }
    };
  return (
    <>
      {d.per.map(([p], i) => (
        <form
          key={i}
          className={`prg${c[i] ? ' ok' : ''}`}
          onSubmit={(e) => {
            e.preventDefault();
            if (!c[i] && er < T) go(i);
          }}
        >
          <Fd l={p}>
            <Tx v={v[i]} on={(x) => setV(v.map((z, j) => (j === i ? x : z)))} />
          </Fd>
          {c[i] ? (
            <b>
              <Ln n="ok" s={20} />
              Certo
            </b>
          ) : (
            <button className="b" disabled={er >= T || !!d.ok}>
              Responder
            </button>
          )}
        </form>
      ))}
      <Falh v={er} m={T} n={`Tentativas, com Intuição d${perK(f, 'intu').d}`} />
      {er >= T && !d.ok && (
        <p className="cta ru">{q.n} não consegue mais. Outra pessoa ainda pode tentar.</p>
      )}
      <details className="ops">
        <summary>Só para o mestre: as respostas</summary>
        {d.per.map(([p, r], i) => (
          <p key={i}>
            {p} <b>{r.replace(/\|/g, 'ou')}</b>
          </p>
        ))}
      </details>
    </>
  );
}
function Equi({ d, f, q, M }: Pr) {
  const tot = Math.floor(perK(f, 'acro').d / 2),
    [eq, setEq] = useState(tot),
    [v, setV] = useState<[number, number] | null>(null),
    [u, setU] = useState<number[]>([]),
    bom = v && Math.abs(v[0] - v[1]) <= 1,
    passo = () => {
      som('dado');
      const a: [number, number] = [D(10), D(10)];
      setV(a);
      setU([]);
      if (Math.abs(a[0] - a[1]) <= 1) anda();
    },
    anda = () => {
      const pt = d.pt + 1;
      M({ pt, ...(pt >= d.nd ? { ok: 1 } : {}) }, `${q.n}: passo ${pt}`);
    },
    soma = (i: 0 | 1) => {
      if (!v || !eq) return;
      som('dado');
      const x = D(4),
        n: [number, number] = i ? [v[0], v[1] + x] : [v[0] + x, v[1]];
      setEq(eq - 1);
      setU([...u, x]);
      setV(n);
      if (Math.abs(n[0] - n[1]) <= 1) anda();
    },
    cai = () => {
      const n = rolaT(d.qd, 'Queda');
      q.g(perde(f, 'pv', n));
      M({ pt: 0, fa: d.fa + 1 }, `${q.n}: caiu, ${n} de dano`);
      setV(null);
      setEq(tot);
    };
  return (
    <>
      <Meta v={d.pt} m={d.nd} n="passos" />
      {v && (
        <div
          className="eqb"
          style={{ ['--g' as string]: `${Math.max(-16, Math.min(16, (v[1] - v[0]) * 3))}deg` }}
        >
          <div>
            <button
              aria-label="Somar d4 no da esquerda"
              disabled={!!bom || !eq}
              onClick={() => soma(0)}
            >
              <b>{v[0]}</b>
            </button>
            <button
              aria-label="Somar d4 no da direita"
              disabled={!!bom || !eq}
              onClick={() => soma(1)}
            >
              <b>{v[1]}</b>
            </button>
          </div>
          <i />
        </div>
      )}
      {v && (
        <p role="status">
          {bom ? (
            <b className="ca">Equilibrado.</b>
          ) : eq ? (
            'Balançou. Toque num dos lados para somar um d4 nele.'
          ) : (
            'Acabaram os dados. A pessoa cai.'
          )}
          {u.length > 0 && ` Saiu ${u[u.length - 1]}.`}
        </p>
      )}
      <Falh v={eq} m={tot} n="Dados de equilíbrio" />
      {v && !bom ? (
        <button className="b gr" onClick={cai}>
          Cair: {d.qd} de dano, e volta ao começo
        </button>
      ) : (
        <button className="b p gr" disabled={!!d.ok} onClick={passo}>
          {v ? 'Próximo passo' : 'Dar o primeiro passo'}
        </button>
      )}
    </>
  );
}
function Sobe({ d, f, q, M }: Pr) {
  const [r, setR] = useState<{ r: Rol; dt: number } | null>(null),
    go = (rap: boolean) => {
      const dt = d.dt + (rap ? d.dr : 0),
        x = testa(f, 'atle', dt);
      som('dado');
      setR({ r: x, dt });
      if (x.ok) {
        const pt = d.pt + (rap ? x.ra : x.rb);
        M({ pt, ...(pt >= d.mp ? { ok: 1 } : {}) }, `${q.n}: subiu ${rap ? x.ra : x.rb}`);
      } else if (dt - x.tot >= 3 && d.pt) {
        q.g(perde(f, 'pv', d.pt));
        M({ pt: 0, fa: d.fa + 1 }, `${q.n}: caiu, ${d.pt} de dano`);
      } else M({}, `${q.n}: não saiu do lugar`);
    };
  return (
    <>
      {r && <Mostra r={r.r} dt={r.dt} />}
      <Meta v={d.pt} m={d.mp} n="até o topo" />
      <div className="g2">
        <button className="b gr" disabled={!!d.ok} onClick={() => go(false)}>
          Com calma: DT {d.dt}
        </button>
        <button className="b p gr" disabled={!!d.ok} onClick={() => go(true)}>
          Depressa: DT {d.dt + d.dr}
        </button>
      </div>
    </>
  );
}
function Alca({ d, f, q, M }: Pr) {
  const k = d.pk || 'acro',
    [r, setR] = useState<{ r: Rol; dt: number; n: number } | null>(null),
    go = (ri: boolean) => {
      const dt = d.dt + (ri ? 3 : 0),
        x = testa(f, k, dt),
        n = x.ok ? 0 : ri ? x.ra : x.rb;
      som('dado');
      setR({ r: x, dt, n });
      if (n) q.g(perde(f, 'pv', n));
      M(
        x.ok ? { ok: 1 } : { fa: d.fa + 1 },
        `${q.n}: ${x.ok ? 'alcançou' : `falhou, ${n} de dano`}`,
      );
    };
  return (
    <>
      {r && (
        <>
          <Mostra r={r.r} dt={r.dt} />
          {r.n > 0 && (
            <p>
              {q.n} perde {r.n} PV.
            </p>
          )}
        </>
      )}
      <div className="g2">
        <button className="b gr" disabled={!!d.ok} onClick={() => go(false)}>
          Com segurança: 2 ações, DT {d.dt}
        </button>
        <button className="b p gr" disabled={!!d.ok} onClick={() => go(true)}>
          No risco: 1 ação, DT {d.dt + 3}
        </button>
      </div>
      <p className="di">Teste de {perK(f, k).n}.</p>
    </>
  );
}
function Segura({ d, f, q, M }: Pr) {
  const [r, setR] = useState<Rol | null>(null),
    go = () => {
      const x = testa(f, 'atle', d.dt, -d.pt);
      som('dado');
      setR(x);
      if (!d.pt) q.g(perde(f, 'pv', 1));
      if (x.ok) M({ pt: d.pt + 1 }, `${q.n}: segurou a rodada ${d.pt + 1}`);
      else M({ pt: 0, fa: d.fa + 1 }, `${q.n}: soltou`);
    },
    es = () => {
      const n = rolaT(d.qd, 'Queda');
      M({}, `Quem estava embaixo perde ${n} PV`);
    };
  return (
    <>
      {r && <Mostra r={r} dt={d.dt} />}
      <p>
        {d.pt ? (
          <>
            <b className="ca">
              Segurando há {d.pt} {d.pt > 1 ? 'rodadas' : 'rodada'}.
            </b>{' '}
            O próximo teste tem {d.pt} {d.pt > 1 ? 'passos' : 'passo'} a menos.
          </>
        ) : r && !r.ok ? (
          'O peso caiu.'
        ) : (
          'Ninguém está segurando.'
        )}
      </p>
      <button className="b p gr" onClick={go}>
        {d.pt ? 'Segurar mais uma rodada' : 'Erguer: gasta 1 PV'}
      </button>
      <div className="lin">
        {d.pt > 0 && (
          <button
            className="b"
            onClick={() => {
              M({ pt: 0, ok: 1 }, `${q.n}: soltou com cuidado`);
            }}
          >
            Soltar, já passaram
          </button>
        )}
        {r && !r.ok && (
          <button className="b" onClick={es}>
            Alguém estava embaixo: {d.qd}
          </button>
        )}
      </div>
    </>
  );
}
function Estica({ d, f, q, M }: Pr) {
  const [k, setK] = useState('perc'),
    [r, setR] = useState<Rol | null>(null),
    ja = d.um && d.per.some((z) => z[0] === k),
    go = () => {
      const x = testa(f, k, d.dt);
      som('dado');
      setR(x);
      const g = x.ok ? (x.cr ? duas(x) : x.ra) : 0,
        pt = d.pt + g,
        fa = d.fa + (x.ok ? 0 : 1);
      M(
        {
          pt,
          fa,
          per: d.um ? [...d.per, [k, q.n] as [string, string]].slice(0, 8) : d.per,
          ...(pt >= d.mp ? { ok: 1 } : fa >= d.mt ? { ok: 2 } : {}),
        },
        `${q.n}, ${perK(f, k).n}: ${x.ok ? `+${g}` : 'falhou'}`,
      );
    };
  return (
    <>
      {r && <Mostra r={r} dt={d.dt} />}
      <Meta v={d.pt} m={d.mp} n="pontos" />
      <Falh v={d.fa} m={d.mt} />
      <label className="fd">
        <span className="lab">Com qual perícia</span>
        <select value={k} onChange={(e) => setK(e.target.value)}>
          {perDe(f).map((z) => (
            <option key={z.k} value={z.k} disabled={d.um && d.per.some((w) => w[0] === z.k)}>
              {z.n} (d{z.d}){d.um && d.per.some((w) => w[0] === z.k) ? ', já usada' : ''}
            </option>
          ))}
        </select>
      </label>
      <button className="b p gr" disabled={!!d.ok || ja} onClick={go}>
        {ja ? 'Essa já foi usada' : 'Testar'}
      </button>
    </>
  );
}
const TELA: Record<Kd, (p: Pr) => React.JSX.Element> = {
  arr: Forca,
  des: Tranca,
  hat: Hack,
  has: Senha,
  equ: Equi,
  esc: Sobe,
  alc: Alca,
  sus: Segura,
  est: Estica,
};
/** Joga um desafio. Sem set, ele vale só enquanto a janela está aberta. */
export function Joga({ id, d0, so }: { id?: string; d0?: Df; so?: Qm }) {
  const app = useApp(),
    { mesa, setMesa } = app,
    [loc, setLoc] = useState<Df | null>(d0 ?? null),
    d = id ? mesa.df.find((q) => q.id === id) : loc,
    g = so ? [{ ...so, f: app.f ?? so.f }] : todos(app),
    [w, setW] = useState(g[0]?.id ?? ''),
    q = g.find((z) => z.id === w) ?? g[0];
  if (!d) return null;
  const S = (n: Df) =>
      id ? setMesa((m) => ({ ...m, df: m.df.map((z) => (z.id === id ? n : z)) })) : setLoc(n),
    M = (o: Partial<Df>, l?: string) =>
      S({ ...d, ...o, log: l ? [l, ...d.log].slice(0, 12) : d.log }),
    t = TDF[d.k],
    T = TELA[d.k];
  return (
    <Mod
      t={d.n || t.n}
      w={680}
      foot={
        d.pt > 0 || d.fa > 0 || d.ok > 0 ? (
          <button
            className="b"
            onClick={() =>
              S({ ...d, pt: 0, fa: 0, ok: 0, log: [], per: d.k === 'est' ? [] : d.per })
            }
          >
            Recomeçar o desafio
          </button>
        ) : undefined
      }
    >
      <div className="grid gap-4 aces">
        <p className="dfc">
          <Ln n={t.ic} s={26} />
          <b>{t.n}</b>
          <span>{conta1(d)}</span>
        </p>
        {d.x && <p className="cta">{d.x}</p>}
        {d.ok > 0 && (
          <div className={`res ${d.ok === 1 ? 'ok' : 'no'}`}>
            <p className="rt">
              <b>{d.ok === 1 ? 'Conseguiram' : d.k === 'des' ? 'A tranca quebrou' : 'Não deu'}</b>
            </p>
          </div>
        )}
        {!q ? (
          <p>Ponha um agente na cena, ou crie uma ficha, para tentar.</p>
        ) : (
          <>
            {g.length > 1 && (
              <div>
                <p className="lab">Quem tenta</p>
                <div className="lin">
                  {g.map((z) => (
                    <button
                      key={z.id}
                      className={`b s${z.id === q.id ? ' sel' : ''}`}
                      style={cvar(corU(z.f))}
                      onClick={() => setW(z.id)}
                    >
                      {z.n}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {!d.ok || d.k === 'des' || d.k === 'hat' ? (
              <T key={q.id + d.id} d={d} f={q.f} q={q} M={M} />
            ) : null}
          </>
        )}
        {d.log.length > 0 && (
          <div className="dlg">
            <p className="lab">O que aconteceu</p>
            {d.log.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        )}
        <details className="ops">
          <summary>Como funciona</summary>
          <div className="ric">
            <Ric t={t.r} />
          </div>
        </details>
      </div>
    </Mod>
  );
}
/** Cria ou muda um desafio. */
export function EdDf({ d, on, bot = 'Guardar' }: { d: Df; on: (d: Df) => void; bot?: string }) {
  const { mesa } = useApp(),
    [q, setQ] = useState(d),
    M = (o: Partial<Df>) => setQ((z) => ({ ...z, ...o })),
    k = q.k,
    tem = (...l: Kd[]) => l.includes(k);
  return (
    <Mod
      t="Montar desafio"
      w={680}
      foot={
        <button
          className="b p gr"
          onClick={() =>
            on(
              novoDf({
                ...q,
                n: q.n.trim() || TDF[k].n,
                per: q.per.filter((z) => z[0] || z[1]),
                sen:
                  k === 'des' && q.sen.length === q.nd && q.sen.every((z) => z <= q.dd)
                    ? q.sen
                    : [],
              }),
            )
          }
        >
          {bot}
        </button>
      }
    >
      <div className="grid gap-4">
        <div className="opl">
          {(Object.keys(TDF) as Kd[]).map((z) => (
            <button
              key={z}
              type="button"
              className={k === z ? 'on' : ''}
              aria-pressed={k === z}
              onClick={() => M({ k: z, sen: [] })}
            >
              <b>
                <Ln n={TDF[z].ic} s={19} /> {TDF[z].n}
              </b>
              <small>{TDF[z].x}</small>
            </button>
          ))}
        </div>
        <Fd l="Nome">
          <Tx v={q.n} on={(n) => M({ n })} placeholder="Porta dos fundos" maxLength={80} />
        </Fd>
        <div className="nums">
          {tem('arr', 'esc', 'alc', 'sus', 'est') && (
            <Ps l="Dificuldade" v={q.dt} a={1} b={40} on={(dt) => M({ dt })} />
          )}
          {tem('arr', 'esc', 'est') && (
            <Ps l="Meta de pontos" v={q.mp} a={1} b={200} on={(mp) => M({ mp })} />
          )}
          {tem('des') && (
            <Ps l="Quantos números" v={q.nd} a={1} b={8} on={(nd) => M({ nd, sen: [] })} />
          )}
          {tem('hat') && (
            <Ps l="Tamanho da sequência" v={q.nd} a={2} b={10} on={(nd) => M({ nd })} />
          )}
          {tem('equ') && <Ps l="Quantos passos" v={q.nd} a={1} b={10} on={(nd) => M({ nd })} />}
          {tem('des') && (
            <Ps l="Tentativas até quebrar" v={q.mt} a={1} b={30} on={(mt) => M({ mt })} />
          )}
          {tem('est') && <Ps l="Falhas até perder" v={q.mt} a={1} b={10} on={(mt) => M({ mt })} />}
        </div>
        {tem('des') && (
          <div>
            <p className="lab">Tipo de dado da senha</p>
            <EscD l="Dado" o={[4, 6, 8, 10, 12]} v={q.dd} on={(dd) => M({ dd, sen: [] })} />
            <Fd l="Senha, com espaço entre os números. Vazia, a ficha cria uma" c="mt-3">
              <Tx
                v={q.sen.join(' ')}
                on={(x) =>
                  M({
                    sen: x.split(/\D+/).filter(Boolean).map(Number).slice(0, 8),
                    nd: Math.max(1, Math.min(8, x.split(/\D+/).filter(Boolean).length || q.nd)),
                  })
                }
              />
            </Fd>
          </div>
        )}
        {tem('equ', 'sus') && (
          <Fd l={k === 'equ' ? 'Dano da queda' : 'Dano de quem for esmagado'}>
            <Tx v={q.qd} on={(qd) => M({ qd })} placeholder="1d6" />
          </Fd>
        )}
        {tem('alc') && (
          <Esc
            l="Perícia"
            o={
              [
                ['acro', 'Acrobacia'],
                ['atle', 'Atletismo'],
              ] as const
            }
            v={(q.pk || 'acro') as 'acro'}
            on={(pk) => M({ pk })}
          />
        )}
        {tem('est') && <Tg l="Cada perícia só vale uma vez" v={q.um} on={(um) => M({ um })} />}
        {tem('has') && (
          <div className="grid gap-3">
            {(q.per.length ? q.per : [['', ''] as [string, string]]).map((z, i, l) => (
              <div key={i} className="cx">
                <div className="lin nw">
                  <Tx
                    aria-label="Pergunta"
                    placeholder="Qual é o nome da filha?"
                    v={z[0]}
                    on={(v) => M({ per: l.map((w, j) => (j === i ? [v, w[1]] : w)) })}
                  />
                  <IB
                    n="x"
                    s={16}
                    t="Tirar pergunta"
                    on={() => M({ per: l.filter((_, j) => j !== i) })}
                  />
                </div>
                <Tx
                  aria-label="Resposta"
                  placeholder="Laura | Laurinha"
                  v={z[1]}
                  on={(v) => M({ per: l.map((w, j) => (j === i ? [w[0], v] : w)) })}
                />
              </div>
            ))}
            <button
              className="b s jsf"
              onClick={() =>
                M({ per: [...(q.per.length ? q.per : [['', ''] as [string, string]]), ['', '']] })
              }
            >
              Mais uma pergunta
            </button>
            <p className="di">Separe com | as respostas que também valem.</p>
          </div>
        )}
        <Fd l="O que o mestre precisa lembrar">
          <Tx area rows={2} v={q.x} on={(x) => M({ x })} />
        </Fd>
        {mesa.lo.length > 0 && (
          <label className="fd">
            <span className="lab">Em qual ponto de interesse</span>
            <select value={q.on} onChange={(e) => M({ on: e.target.value })}>
              <option value="">Nenhum</option>
              {mesa.lo.map((l) => (
                <option key={l.id} value={l.n}>
                  {l.n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </Mod>
  );
}
export const Botao = ({ d }: { d: Df }) => {
  const { open } = useApp();
  return (
    <button
      type="button"
      className={`dfb${d.ok === 1 ? ' ok' : d.ok === 2 ? ' no' : ''}`}
      onClick={() => open(<Joga id={d.id} />)}
    >
      <Ln n={d.ok === 1 ? 'ok' : TDF[d.k].ic} s={24} />
      <span>
        <b>{d.n || TDF[d.k].n}</b>
        <small>
          {TDF[d.k].n}, {conta1(d)}
          {d.ok === 1
            ? '. Vencido'
            : d.ok === 2
              ? '. Perdido'
              : d.pt || d.fa
                ? '. Em andamento'
                : ''}
        </small>
      </span>
    </button>
  );
};
/** A lista de desafios da mesa. */
export function Desafios() {
  const { mesa: m, setMesa, open, close, toast } = useApp(),
    poe = (l: Partial<Df>[]) =>
      setMesa((x) => ({ ...x, df: [...x.df, ...l.map((z) => novoDf(z))].slice(0, 60) })),
    novo = (o: Partial<Df>) =>
      open(
        <EdDf
          d={novoDf(o)}
          on={(d) => {
            setMesa((x) => ({ ...x, df: [...x.df, d].slice(0, 60) }));
            close();
          }}
          bot="Pôr na mesa"
        />,
      );
  return (
    <>
      <Pn
        t="Desafios de acesso"
        v={2}
        end={
          <>
            <button className="b s p" onClick={() => novo({})}>
              Montar
            </button>
            {m.df.length > 0 && (
              <button className="b s" onClick={() => setMesa((x) => ({ ...x, df: [] }))}>
                Limpar
              </button>
            )}
          </>
        }
      >
        <p className="di">
          Portas, trancas, computadores, telhados. Toque num para jogar: a ficha faz a conta e já
          tira os PV de quem se machuca.
        </p>
        {m.df.length ? (
          <div className="dfl">
            {m.df.map((d) => (
              <div key={d.id}>
                <Botao d={d} />
                <IB
                  n="lapis"
                  s={17}
                  t={`Mudar ${d.n}`}
                  on={() =>
                    open(
                      <EdDf
                        d={d}
                        on={(n) => {
                          setMesa((x) => ({
                            ...x,
                            df: x.df.map((z) => (z.id === d.id ? { ...n, id: d.id } : z)),
                          }));
                          close();
                        }}
                      />,
                    )
                  }
                />
                <IB
                  n="x"
                  s={17}
                  t={`Tirar ${d.n}`}
                  on={() => setMesa((x) => ({ ...x, df: x.df.filter((z) => z.id !== d.id) }))}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="vaz">
            Nenhum na mesa. Escolha um exemplo aqui embaixo, ou use uma missão, que já vem com os
            dela.
          </p>
        )}
      </Pn>
      <Pn t="Exemplos" v={3}>
        <div className="grid gap-4">
          {PRONT.map(([t, l]) => (
            <div key={t}>
              <h3>{t}</h3>
              <div className="lin">
                {l.map((d) => (
                  <button
                    key={d.n}
                    className="b s"
                    onClick={() => {
                      poe([d]);
                      toast(`${d.n} na mesa`);
                    }}
                  >
                    <Ln n={TDF[d.k!].ic} s={18} />
                    {d.n}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div>
            <h3>Das missões dos playtests</h3>
            <div className="lin">
              {Object.entries(DFM).map(([n, l]) => (
                <button
                  key={n}
                  className="b s"
                  onClick={() => {
                    poe(l);
                    toast(`${l.length} desafios na mesa`);
                  }}
                >
                  {n}, {l.length}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Pn>
    </>
  );
}
/** Desafio rápido com a ficha aberta. */
export function Rapido() {
  const { f, up, open } = useApp(),
    so: Qm = { id: 'eu', n: f!.nome || 'Você', f: f!, g: (n) => up('desafio', () => n) },
    vai = (d: Partial<Df>) => open(<Joga d0={novoDf(d)} so={so} />);
  return (
    <Mod
      t="Desafio de acesso"
      w={680}
      foot={
        <button
          className="b p gr"
          onClick={() => open(<EdDf d={novoDf()} on={(d) => vai(d)} bot="Jogar" />)}
        >
          Montar outro
        </button>
      }
    >
      <div className="grid gap-4">
        {PRONT.map(([t, l]) => (
          <div key={t}>
            <h3>{t}</h3>
            <div className="opl">
              {l.map((d) => (
                <button key={d.n} onClick={() => vai(d)}>
                  <b>
                    <Ln n={TDF[d.k!].ic} s={19} /> {d.n}
                  </b>
                  <small>
                    {TDF[d.k!].n}, {conta1(novoDf(d))}
                  </small>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Mod>
  );
}
