/* Os testes. */
import { useEffect, useState } from 'react';
import { AT, DDC, DDS, FCRIT, type Ak, type Dd } from './base';
import { D, naFase, atT, corU, ehImp, nAt, passo, perDe, perK, type F, type Hx } from './tipos';
import { Dado, EscD, Esc, Info, Mod, Ps, Tg, cvar, useApp } from './ui';
import { som } from './som';
import { naoAge, penas, poeCn, temC } from './dados-cond';
import { LES, MORTE, TRA, bonP, faixa, levaQ, rolaQ, sequela, type Qd } from './dados-queda';
import { duas, par } from './teste';
import { avisaMesa } from './dados-mesa';
export interface Rol {
  d: Dd[];
  v: number[];
  pav: number;
  an: boolean[];
  us: boolean[];
  tot: number;
  ra: number;
  rb: number;
  cr: boolean;
  fc: boolean;
  ok: boolean;
  /** lesões e traumas, já no total */ mo: number;
}
/** Conta o teste: anula os menores que o pavor e soma até três dados. */
export function conta(d: Dd[], v: number[], pav: number, dt: number, mo = 0): Rol {
  const an = v.map((x) => pav > 0 && x < pav),
    vv = v
      .map((x, i) => [x, i])
      .filter(([, i]) => !an[i])
      .sort((a, b) => b[0] - a[0]),
    us = v.map(() => false);
  vv.slice(0, 3).forEach(([, i]) => (us[i] = true));
  const l = vv.map((q) => q[0]),
    tot = l.slice(0, 3).reduce((a, b) => a + b, 0) + mo,
    cr = l.some((x, i) => x >= 6 && l.indexOf(x) !== i),
    fc = !l.length || (l.length > 1 && l.every((x) => x === 1));
  return {
    d,
    v,
    pav,
    an,
    us,
    tot,
    ra: l[0] ?? 0,
    rb: l[l.length - 1] ?? 0,
    cr,
    fc,
    ok: cr || (!fc && tot >= dt),
    mo,
  };
}
export const rolaDs = (d: Dd[], pav: boolean, dt: number, mo = 0, titulo = 'Teste') => {
  const r = conta(
    d,
    d.map((q) => D(q)),
    pav ? D(6) : 0,
    dt,
    mo,
  );
  contaMesa(r, titulo);
  return r;
};
/** Manda o teste para a mesa: os dados que somaram, e no título os que ficaram de fora. */
export const contaMesa = (r: Rol, titulo: string) => {
  const fora = r.d.flatMap((q, i) => (r.us[i] ? [] : [`d${q}: ${r.v[i]}`]));
  avisaMesa({
    titulo: `${titulo}${r.cr ? ', crítico' : r.fc ? ', falha crítica' : ''}${fora.length ? ` (fora: ${fora.join(', ')})` : ''}`,
    dados: r.d.flatMap((q, i) => (r.us[i] ? [{ faces: q, valor: r.v[i] }] : [])),
    soma: r.mo,
  });
};
/** Rola coisas como 2d4+1. */
export const rolaT = (t: string, titulo = 'Rolagem'): number => {
  const dados: { faces: number; valor: number }[] = [];
  const total = t
    .replace(/\s/g, '')
    .split('+')
    .reduce((a, q) => {
      const m = q.match(/^(\d*)d(\d+)$/i);
      return (
        a +
        (m
          ? Array.from({ length: Number(m[1] || 1) }, () => {
              const valor = D(Number(m[2]));
              dados.push({ faces: Number(m[2]), valor });
              return valor;
            }).reduce((x, y) => x + y, 0)
          : Number(q) || 0)
      );
    }, 0);
  if (dados.length)
    avisaMesa({ titulo, dados, soma: total - dados.reduce((x, y) => x + y.valor, 0) });
  return total;
};
const CF: [number, string][] = [
  [4, 'Fácil'],
  [7, 'Comum'],
  [10, 'Difícil'],
  [13, 'Muito'],
  [16, 'Extrema'],
];
function Gira({ d, v, c, g }: { d: Dd; v: number; c: string; g: number }) {
  const [x, setX] = useState(v);
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      n++;
      setX(n > 7 ? v : 1 + Math.floor(Math.random() * d));
      if (n > 7) clearInterval(t);
    }, 62);
    return () => clearInterval(t);
  }, [g]);
  return (
    <span className={`gir ${c}`} key={g}>
      <Dado d={d} s={92} v={x} />
      <small>d{d}</small>
    </span>
  );
}
/** Faz um teste com a ficha aberta, ou com uma criatura da mesa. */
const EC: Dd[] = [4, 6, 8, 10, 12];
/** Mexe primeiro no dado da perícia. O que passar vai para o atributo. */
const passosR = (p: Dd, a: Dd, n: number): [Dd, Dd] => {
  const d = passo(p, n),
    foi = p === 20 ? n : EC.indexOf(d) - EC.indexOf(p);
  return [d, passo(a, n < 0 ? n - foi : 0)];
};
export function Rolar({
  f: f0,
  p = 'perc',
  at: a0,
  bonus = 0,
  nome,
}: {
  f?: F;
  p?: string;
  at?: Ak;
  bonus?: number;
  nome?: string;
}) {
  const { f: fa, up, open, toast } = useApp(),
    f = f0 ?? fa!,
    s = f0 ? null : f,
    L = perDe(f);
  const [k, setK] = useState(p),
    [at, setAt] = useState<Ak>(a0 ?? perK(f, p).a),
    [so, setSo] = useState(!!a0),
    [dt, setDt] = useState(7),
    [vt, setVt] = useState(0),
    bf: Dd[] = f.t === 'c' && f.fas[f.fn]?.d ? [f.fas[f.fn].d as Dd] : [],
    [ex, setEx] = useState<Dd[]>(bf),
    [pv, setPv] = useState(s?.pav ?? false),
    [us, setUs] = useState<string[]>([]),
    [imp, setImp] = useState(0),
    [rl, setRl] = useState<string[]>([]),
    [bo, setBo] = useState(bonus),
    [r, setR] = useState<(Rol & { g: number }) | null>(null),
    [re, setRe] = useState('');
  const P = perK(f, k),
    sq = sequela(f, so ? '' : k, at),
    mo = sq.reduce((x, y) => x + y[1], 0),
    pn = so ? [] : penas(f, k),
    pt0 = pn.reduce((x, y) => x + y[1], 0),
    pr = so ? null : passosR(P.d, atT(f, at), vt + pt0),
    dA = pr ? pr[1] : atT(f, at),
    dP = pr ? pr[0] : P.d,
    vale = (h: Hx) =>
      !!h.uso && (!h.uso.at || h.uso.at === at) && (!h.uso.ps || (!so && h.uso.ps.includes(k))),
    hs = s?.hab.filter((h) => vale(h) && !h.uso!.re && !h.uso!.mud) ?? [],
    him = s?.hab.find(ehImp),
    tem = !!him,
    dez = /\[10\]/.test(him?.x ?? ''),
    di: Dd = imp === 2 ? 10 : 4,
    ds: Dd[] = [
      ...(so ? [dA, dA] : [dP, dA]),
      ...ex,
      ...(imp ? [di] : []),
      ...hs.filter((h) => us.includes(h.id) && h.uso!.d).map((h) => h.uso!.d!),
      ...(s?.rel.filter((q) => rl.includes(q.id)).map((q) => ([4, 6, 8, 12] as Dd[])[q.g]) ?? []),
    ],
    custo = hs.filter((h) => us.includes(h.id)).reduce((t, h) => t + (h.uso!.pd ?? 0), 0);
  const go = () => {
    if (s && custo > s.pd) {
      toast(`Precisa de ${custo} PD`);
      return;
    }
    som('dado');
    const x = rolaDs(ds, pv, dt, mo, `${s ? '' : `${f.nome}: `}${nome ?? (so ? nAt(f, at) : P.n)}`);
    setRe('');
    setR({ ...x, g: Date.now() });
    if (s)
      up('teste', (z) => ({
        ...z,
        pav: pv,
        pd: Math.max(0, z.pd - custo - (custo > 0 && temC(z, 'alquebrado') ? 1 : 0)),
        imp: Math.max(0, Math.min(z.impM, z.imp - imp + (tem && !x.ok ? 1 : 0))),
        rel: z.rel.map((q) => (rl.includes(q.id) ? { ...q, us: true } : q)),
        reg: [
          `${so ? nAt(f, at) : P.n}: ${x.tot} contra ${dt}, ${x.cr ? 'crítico' : x.fc ? 'falha crítica' : x.ok ? 'passou' : 'falhou'}`,
          ...z.reg,
        ].slice(0, 40),
      }));
    setUs([]);
    setImp(0);
    setRl([]);
    setEx(bf);
  };
  /* mudar o que já caiu */ const muda = (i: number, v: number, l: string, g: (z: F) => F) => {
      if (!r) return;
      const n = conta(
          r.d,
          r.v.map((q, j) => (j === i ? v : q)),
          r.pav,
          dt,
          r.mo,
        ),
        dif = tem && n.ok !== r.ok ? (n.ok ? -1 : 1) : 0;
      setR({ ...n, g: r.g });
      up(l, (z) => {
        const q = g(z);
        return { ...q, imp: Math.max(0, Math.min(q.impM, q.imp + dif)) };
      });
    },
    mk = s?.hab.find((h) => h.uso?.mud && h.bar),
    nm = mk?.bar?.v ?? 0,
    rer = s?.hab.filter((h) => h.uso?.re && vale(h) && (h.uso.pd ?? 0) <= s.pd) ?? [],
    hre = rer.find((h) => h.id === re);
  const gm = (z: F): F => ({
    ...z,
    hab: z.hab.map((h) =>
      h.id === mk!.id && h.bar ? { ...h, bar: { ...h.bar, v: h.bar.v - 1 } } : h,
    ),
  });
  return (
    <Mod
      t={nome ?? (so ? nAt(f, at) : P.n)}
      w={620}
      foot={
        <>
          <span className="fds">
            {ds.map((d, i) => (
              <Dado key={i} d={d} s={38} />
            ))}
            {pv && <Dado d={6} s={38} c="pv" v="!" />}
            {custo > 0 && <small>−{custo} PD</small>}
          </span>
          <button className="b p gr" onClick={go}>
            {r ? 'Rolar de novo' : 'Rolar'}
          </button>
        </>
      }
    >
      <div className="grid gap-4" style={cvar(corU(f))}>
        {r && (
          <div className={`res ${r.cr ? 'cr' : r.fc ? 'fc' : r.ok ? 'ok' : 'no'}`}>
            <div className="girs">
              {r.d.map((d, i) => (
                <span key={i} className="gmd">
                  {hre ? (
                    <button
                      type="button"
                      className="rer"
                      aria-label={`Rolar o d${d} de novo`}
                      disabled={r.v[i] === 1}
                      onClick={() => {
                        som('dado');
                        muda(i, D(d), hre.n, (z) => ({
                          ...z,
                          pd: Math.max(0, z.pd - (hre.uso!.pd ?? 0)),
                        }));
                        setRe('');
                      }}
                    >
                      <Gira key={`${r.g}${r.v[i]}`} d={d} v={r.v[i]} g={r.g} c="" />
                    </button>
                  ) : (
                    <Gira
                      key={`${r.g}${r.v[i]}`}
                      d={d}
                      v={r.v[i]}
                      g={r.g}
                      c={r.an[i] ? 'an' : r.us[i] ? '' : 'fr'}
                    />
                  )}
                  {mk && nm > 0 && !hre && (
                    <span className="mm">
                      <button
                        type="button"
                        aria-label="Baixar 1"
                        disabled={r.v[i] <= 1}
                        onClick={() => muda(i, r.v[i] - 1, mk.n, gm)}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        aria-label="Subir 1"
                        disabled={r.v[i] >= d}
                        onClick={() => muda(i, r.v[i] + 1, mk.n, gm)}
                      >
                        +
                      </button>
                    </span>
                  )}
                </span>
              ))}
              {r.pav > 0 && <Gira d={6} v={r.pav} g={r.g} c="pv" />}
            </div>
            <p className="rt" role="status">
              <b>{r.cr ? 'Crítico' : r.fc ? 'Falha crítica' : r.ok ? 'Passou' : 'Falhou'}</b>
              <span>
                {r.tot} contra {dt}
              </span>
            </p>
            {r.mo !== 0 && (
              <p className="di">
                O total já conta {r.mo > 0 ? `+${r.mo}` : `−${-r.mo}`} de lesão ou trauma.
              </p>
            )}
            <p className="rra">
              <span>
                Maior <b>{r.ra}</b>
              </span>
              <span>
                Menor <b>{r.rb}</b>
              </span>
              <span>
                Dano <b>{(r.cr ? duas(r) : r.ra) + bo}</b>
              </span>
              <Ps l="Bônus da arma" h v={bo} a={-5} b={20} on={setBo} />
            </p>
            {r.pav > 0 && r.an.some(Boolean) && (
              <p className="di">O pavor deu {r.pav} e anulou o que saiu menor.</p>
            )}
            {mk && nm > 0 && (
              <p className="di">
                {mk.n}: {nm} {nm > 1 ? 'marcadores' : 'marcador'}. Cada toque em + ou − gasta um.
              </p>
            )}
            {rer.length > 0 && (
              <div className="lin centro">
                {rer.map((h) => (
                  <button
                    key={h.id}
                    className={`b s${re === h.id ? ' sel' : ''}`}
                    onClick={() => setRe(re === h.id ? '' : h.id)}
                  >
                    {re === h.id
                      ? 'Toque no dado'
                      : `${h.n}: rolar um dado de novo${h.uso!.pd ? `, ${h.uso!.pd} PD` : ''}`}
                  </button>
                ))}
              </div>
            )}
            {r.fc && (
              <button className="b" onClick={() => open(<Falhou />)}>
                Ver o que acontece
              </button>
            )}
            {tem && !r.ok && <p className="di">Falhou: encheu um espaço de Ímpeto.</p>}
          </div>
        )}
        {s && naoAge(f).length > 0 && (
          <p className="cta ru">{naoAge(f).join(' e ')}: não age nesta rodada.</p>
        )}
        {pn.length > 0 && (
          <p className="cta">
            {pn.map(([n, v]) => `${n}: ${-v} ${v < -1 ? 'passos' : 'passo'} a menos`).join('. ')}.
            Já está na conta.
          </p>
        )}
        {sq.length > 0 && (
          <p className="cta">
            {sq.map(([n, v]) => `${n}: ${v > 0 ? `+${v}` : `−${-v}`} no total`).join('. ')}. Já está
            na conta.
          </p>
        )}
        <div className="g2">
          <label className="fd">
            <span className="lab">Perícia</span>
            <select
              value={so ? '' : k}
              onChange={(e) => {
                if (!e.target.value) {
                  setSo(true);
                  return;
                }
                setSo(false);
                setK(e.target.value);
                setAt(perK(f, e.target.value).a);
              }}
            >
              <option value="">Só o atributo</option>
              {L.map((q) => (
                <option key={q.k} value={q.k}>
                  {q.n} (d{q.d})
                </option>
              ))}
            </select>
          </label>
          <Esc
            l="Atributo"
            o={AT.map((q) => [q[0], `${nAt(f, q[0])} d${atT(f, q[0])}`] as const)}
            v={at}
            on={setAt}
          />
        </div>
        {!so && k.startsWith('x_') && f.px.find((q) => 'x_' + q.id === k)?.x && (
          <p className="cta">{f.px.find((q) => 'x_' + q.id === k)!.x}</p>
        )}
        <div>
          <p className="lab">Dificuldade</p>
          <div className="lin ac">
            {CF.map(([n, x]) => (
              <button key={n} className={`b s${dt === n ? ' sel' : ''}`} onClick={() => setDt(n)}>
                {x} {n}
              </button>
            ))}
            <Ps l="Dificuldade" h v={dt} a={1} b={40} on={setDt} />
          </div>
        </div>
        <div className="g2">
          <Ps l="Vantagem na perícia" v={vt} a={-4} b={4} on={setVt} />
          <div>
            <p className="lab">Somar um dado{bf.length > 0 && `. A fase já soma d${bf[0]}`}</p>
            <div className="ed">
              {DDS.slice(0, 4).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-label={`Somar d${d}`}
                  onClick={() => setEx((x) => [...x, d])}
                >
                  <Dado d={d} s={32} />
                </button>
              ))}
              {ex.length > 0 && (
                <button className="lk" onClick={() => setEx([])}>
                  Tirar
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="grid gap-2">
          <Tg l="Dado de Pavor" x="Um d6 que anula todo dado menor que ele" v={pv} on={setPv} />
          {s && tem && s.imp > 0 && (
            <Tg
              l={`Ímpeto: gastar 1 e somar um d4 (tem ${s.imp})`}
              v={imp === 1}
              on={(v) => setImp(v ? 1 : 0)}
            />
          )}
          {s && tem && dez && s.imp > 1 && (
            <Tg l="Ímpeto: gastar 2 e somar um d10" v={imp === 2} on={(v) => setImp(v ? 2 : 0)} />
          )}
          {hs.map((h) => (
            <Tg
              key={h.id}
              l={`${h.n}${h.uso!.d ? `: somar d${h.uso!.d}` : ''}`}
              x={h.uso!.pd ? `Custa ${h.uso!.pd} PD` : undefined}
              v={us.includes(h.id)}
              on={(v) => setUs((x) => (v ? [...x, h.id] : x.filter((q) => q !== h.id)))}
            />
          ))}
          {s?.rel
            .filter((q) => q.g > 0 && !q.us)
            .map((q) => (
              <Tg
                key={q.id}
                l={`Lembrar de ${q.n}: somar d${[4, 6, 8, 12][q.g]}`}
                x="Uma vez por missão"
                v={rl.includes(q.id)}
                on={(v) => setRl((x) => (v ? [...x, q.id] : x.filter((w) => w !== q.id)))}
              />
            ))}
        </div>
      </div>
    </Mod>
  );
}
/** Tabela da falha crítica: sorteia, e mostra tudo para escolher. */
export function Falhou() {
  const { f, up, close, toast } = useApp(),
    [i, setI] = useState(() => D(8) - 1),
    [n, setN] = useState(() => D(4)),
    [a, setA] = useState<Ak>('f'),
    t = FCRIT[i],
    s = f;
  const go = () => {
    if (s) {
      if (t[2] === 'pv') up('acidente', (x) => ({ ...x, pv: Math.max(0, x.pv - n) }));
      if (t[2] === 'pd') up('frustração', (x) => ({ ...x, pd: Math.max(0, x.pd - n) }));
      if (t[2] === 'at')
        up('falha crítica', (x) => ({ ...x, tmp: { ...x.tmp, [a]: Math.max(-4, x.tmp[a] - 1) } }));
    }
    toast(t[0]);
    close();
  };
  return (
    <Mod
      t="Falha crítica"
      w={560}
      foot={
        <>
          <button
            className="b"
            onClick={() => {
              som('dado');
              setI(D(8) - 1);
              setN(D(4));
            }}
          >
            Rolar 1d8
          </button>
          <button className="b p gr" onClick={go}>
            {s && t[2] ? 'Aplicar' : 'Pronto'}
          </button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="opl">
          {FCRIT.map((q, j) => (
            <button
              key={j}
              className={j === i ? 'on' : ''}
              aria-pressed={j === i}
              onClick={() => setI(j)}
            >
              <b>
                {j + 1}. {q[0]}
              </b>
              <small>{q[1]}</small>
            </button>
          ))}
        </div>
        {(t[2] === 'pv' || t[2] === 'pd') && (
          <p>
            Saiu <b className="ca">{n}</b> no d4.
          </p>
        )}
        {t[2] === 'at' && (
          <Esc l="Qual atributo desce" o={AT.map((q) => [q[0], q[1]] as const)} v={a} on={setA} />
        )}
      </div>
    </Mod>
  );
}
/** PV ou PD chegou a zero: o teste, o que cada resultado faz e a tabela do d20. */
export function Zerou({ k }: { k: 'pv' | 'pd' }) {
  const { f, up, close } = useApp(),
    s = f!,
    V = k === 'pv',
    px = V && s.t === 'c' && s.fas[s.fn + 1] ? s.fn + 1 : 0,
    p = V ? 'vig' : 'disc',
    P = perK(s, p),
    n = V ? s.zp : s.zd,
    [r, setR] = useState<(Rol & { dt: number; g: number }) | null>(null),
    [t, setT] = useState<{ q: Qd; v: number; b: number; g: number } | null>(null),
    [nl, setNl] = useState(false),
    dt = 7 + n * 3,
    T = V ? LES : TRA,
    bo = bonP(s),
    mo = sequela(s, p, P.a).reduce((a, q) => a + q[1], 0);
  if (px && s.t === 'c')
    return (
      <Mod
        t={`Fim da fase ${px}`}
        w={500}
        foot={
          <>
            <button className="b" onClick={close}>
              Ainda não
            </button>
            <button
              className="b p gr"
              onClick={() => {
                up('fase', (x) => (x.t === 'c' ? naFase(x, px) : x));
                close();
              }}
            >
              Começar a fase {px + 1}
            </button>
          </>
        }
      >
        <p>
          {s.nome} não caiu. A fase {px + 1} começa com <b>{s.fas[px].pv} PV</b>
          {s.fas[px].d ? (
            <>
              , e ele soma <b>d{s.fas[px].d}</b> em todos os testes
            </>
          ) : null}
          .
        </p>
      </Mod>
    );
  if (s.t === 'c')
    return (
      <Mod
        t={V ? 'PV em zero' : 'PD em zero'}
        w={500}
        foot={
          <button className="b p gr" onClick={close}>
            Fechar
          </button>
        }
      >
        <p>
          {V
            ? `${s.nome || 'A criatura'} saiu de combate. Criatura não testa lesão.`
            : `${s.nome || 'A criatura'} ficou sem PD e não usa mais o que gasta PD. Criatura não testa trauma.`}
        </p>
      </Mod>
    );
  const go = () => {
    som('dado');
    const x = rolaDs(
      [...par(s, p), ...(V && nl ? [6 as Dd] : [])],
      s.pav,
      dt,
      mo,
      V ? 'Teste de lesão' : 'Teste de trauma',
    );
    setR({ ...x, dt, g: Date.now() });
    setT(null);
    up(V ? 'teste de lesão' : 'teste de trauma', (y) => {
      let z = {
        ...y,
        reg: [
          `${V ? 'Lesão' : 'Trauma'}, ${P.n}: ${x.tot} contra ${dt}, ${x.cr ? 'crítico' : x.fc ? 'falha crítica' : x.ok ? 'passou' : 'falhou'}`,
          ...y.reg,
        ].slice(0, 40),
      } as F;
      z = V ? { ...z, zp: z.zp + 1 } : { ...z, zd: z.zd + 1 };
      if (V) {
        const li = z.con.filter((q) => q.k !== 'inconsciente' && q.k !== 'moribundo');
        z = x.cr
          ? { ...z, pv: Math.max(1, z.pv), con: li }
          : x.fc
            ? {
                ...z,
                les: [...z.les, MORTE].slice(-12),
                con: poeCn(li, { k: 'inconsciente', r: 0 }),
              }
            : {
                ...z,
                con: poeCn(poeCn(li, { k: 'inconsciente', r: 0 }), { k: 'moribundo', r: 0 }),
              };
      }
      return z;
    });
  };
  const tab = () => {
    som('dado');
    const a = rolaQ(s, k),
      b = V && nl ? rolaQ(s, k) : a,
      x = b.v > a.v ? b : a;
    setT({ ...x, g: Date.now() });
    up(V ? 'lesão' : 'trauma', (y) => {
      const z = levaQ(y, k, x.q);
      return {
        ...z,
        reg: [`${x.q.n}: ${x.v}${x.b ? ` +${x.b}` : ''} no d20`, ...z.reg].slice(0, 40),
      };
    });
  };
  const falhou = r && !r.ok && !(V && r.fc),
    RS: [string, string, boolean][] = V
      ? [
          ['Crítico', 'Recupera 1 PV e continua de pé.', !!r?.cr],
          [
            'Passou',
            'Fica inconsciente e moribundo. Testa de novo no fim de cada rodada.',
            !!r && r.ok && !r.cr,
          ],
          ['Falhou', 'Rola o d20 na tabela de lesões.', !!falhou],
          ['Falha crítica', 'Morre.', !!r?.fc],
        ]
      : [
          ['Passou', 'Aguentou. Nada acontece.', !!r?.ok],
          ['Falhou', 'Rola o d20 na tabela de traumas.', !!r && !r.ok],
        ];
  return (
    <Mod
      t={V ? 'PV em zero: lesão' : 'PD em zero: trauma'}
      w={640}
      foot={
        t || (r && !falhou) ? (
          <button className="b p gr" onClick={close}>
            Fechar
          </button>
        ) : falhou ? (
          <button className="b p gr" onClick={tab}>
            Rolar o d20{bo ? ` +${bo}` : ''} na tabela
          </button>
        ) : (
          <button className="b p gr" onClick={go}>
            Testar {P.n}, dificuldade {dt}
          </button>
        )
      }
    >
      <div className="grid gap-4">
        {t ? (
          <div className={`res ${t.q.fim ? 'fc' : t.q.so ? 'ok' : 'no'}`}>
            <div className="girs">
              <Gira d={20} v={t.v} g={t.g} c="" />
            </div>
            <p className="rt" role="status">
              <b>{t.q.n}</b>
              <span>
                {t.v}
                {t.b ? ` +${t.b}` : ''} no d20
              </span>
            </p>
            <p>{t.q.x}</p>
            <p className="di">
              {t.q.fim
                ? 'Isso é o fim da personagem, pelas regras. A mesa decide como acontece.'
                : t.q.so
                  ? 'Já está aplicado.'
                  : `Já está anotado em ${V ? 'Lesões' : 'Traumas'}, na ficha.`}
            </p>
          </div>
        ) : (
          r && (
            <div className={`res ${r.cr ? 'cr' : r.fc ? 'fc' : r.ok ? 'ok' : 'no'}`}>
              <div className="girs">
                {r.d.map((d, i) => (
                  <Gira key={i} d={d} v={r.v[i]} g={r.g} c={r.an[i] ? 'an' : ''} />
                ))}
              </div>
              <p className="rt" role="status">
                <b>{r.cr ? 'Crítico' : r.fc ? 'Falha crítica' : r.ok ? 'Passou' : 'Falhou'}</b>
                <span>
                  {r.tot} contra {r.dt}
                </span>
              </p>
            </div>
          )
        )}
        {!r && (
          <p>
            {V ? (
              <>
                {s.nome || 'A pessoa'} caiu. Teste <b className="ca">{P.n}</b> para ver o tamanho do
                estrago.
              </>
            ) : (
              <>
                Se o que zerou o PD veio de fora, como um susto ou um ataque, teste{' '}
                <b className="ca">{P.n}</b>. Se a pessoa gastou por conta própria, não precisa.
              </>
            )}{' '}
            A dificuldade começa em 7 e sobe 3 a cada teste da cena. Este é o {n + 1}º.
          </p>
        )}
        {V && !r && (
          <Tg
            l="Foi dano que não mata"
            x="Soma d6 no teste. Na tabela, rola dois d20 e fica com o maior"
            v={nl}
            on={setNl}
          />
        )}
        {!t && (
          <div className="qds">
            {RS.map(([a, b, o]) => (
              <p key={a} className={o ? 'on' : ''}>
                <b>{a}</b>
                <span>{b}</span>
              </p>
            ))}
          </div>
        )}
        <details className="ops" open={!!falhou && !t}>
          <summary>{V ? 'Tabela de lesões' : 'Tabela de traumas'}</summary>
          <div className="qds tbq">
            {T.map((q) => (
              <p key={q.n} className={t?.q === q ? 'on' : ''}>
                <i>{faixa(q)}</i>
                <b>{q.n}</b>
                <span>{q.x}</span>
              </p>
            ))}
          </div>
          <p className="di">
            {bo ? `Você soma ${bo} no d20 pelo patamar. ` : ''}
            {V
              ? 'Lesão que a pessoa já tem é rolada de novo.'
              : 'Do 6 ao 10, dura até alguém tratar. Trauma repetido é rolado de novo.'}
          </p>
        </details>
      </div>
    </Mod>
  );
}
/** Dados soltos. */
export function Soltos() {
  const { toast } = useApp(),
    [l, setL] = useState<Dd[]>([]),
    [r, setR] = useState<{ v: number[]; g: number } | null>(null);
  return (
    <Mod
      t="Dados soltos"
      w={520}
      foot={
        <>
          <button
            className="b"
            onClick={() => {
              setL([]);
              setR(null);
            }}
          >
            Limpar
          </button>
          <button
            className="b p gr"
            onClick={() => {
              if (!l.length) {
                toast('Toque nos dados primeiro');
                return;
              }
              som('dado');
              const v = l.map((d) => D(d));
              avisaMesa({
                titulo: 'Dados soltos',
                dados: l.map((faces, i) => ({ faces, valor: v[i] })),
                soma: 0,
              });
              setR({ v, g: Date.now() });
            }}
          >
            Rolar
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <EscD
          l="Pôr dado"
          v={0 as Dd}
          o={DDC}
          on={(d) => {
            setL((x) => [...x, d].slice(0, 12));
            setR(null);
          }}
        />
        {r ? (
          <div className="res">
            <div className="girs">
              {l.map((d, i) => (
                <Gira key={`${r.g}${i}`} d={d} v={r.v[i]} g={r.g} c="" />
              ))}
            </div>
            <p className="rt">
              <b>{r.v.reduce((a, b) => a + b, 0)}</b>
              <span>
                maior {Math.max(...r.v)}, menor {Math.min(...r.v)}
              </span>
            </p>
          </div>
        ) : (
          <div className="girs">
            {l.map((d, i) => (
              <button
                key={i}
                onClick={() => setL((x) => x.filter((_, j) => j !== i))}
                aria-label={`Tirar d${d}`}
              >
                <Dado d={d} s={64} />
              </button>
            ))}
          </div>
        )}
      </div>
    </Mod>
  );
}
/** Os espaços de Ímpeto. */
export function Impeto() {
  const { f, up, open, close, toast } = useApp(),
    s = f!,
    x0 = s.hab.find(ehImp)?.x ?? '',
    ae = /\{i\}\{i\}\{i\}\{i\}\{i\}/.test(x0) ? 5 : /ação extra/i.test(x0) ? 3 : 0;
  return (
    <Mod t="Ímpeto" w={520}>
      <div className="grid gap-4">
        <div className="impb">
          {Array.from({ length: s.impM }, (_, i) => (
            <button
              key={i}
              className={i < s.imp ? 'on' : ''}
              aria-label={`Espaço ${i + 1}`}
              onClick={() => up('ímpeto', (x) => ({ ...x, imp: x.imp === i + 1 ? i : i + 1 }))}
            />
          ))}
        </div>
        <p>Falhou num teste, enche um. Esvazia no fim da cena.</p>
        <button className="b gr" disabled={s.imp < 1} onClick={() => open(<Rolar />)}>
          Gastar num teste
        </button>
        <div>
          <p className="lab">Gastar 3: subir um atributo até o fim da cena</p>
          <div className="lin">
            {AT.map(([k]) => (
              <button
                key={k}
                className="b"
                disabled={s.imp < 3}
                onClick={() => {
                  up('ímpeto', (x) => ({
                    ...x,
                    imp: x.imp - 3,
                    tmp: { ...x.tmp, [k]: Math.min(4, x.tmp[k] + 1) },
                  }));
                  toast(`${nAt(s, k)} subiu um passo`);
                  close();
                }}
              >
                {nAt(s, k)}
              </button>
            ))}
          </div>
        </div>
        {ae > 0 && (
          <button
            className="b gr"
            disabled={s.imp < ae}
            onClick={() => {
              up('ímpeto', (x) => ({ ...x, imp: x.imp - ae }));
              toast('Mais uma ação nesta rodada');
              close();
            }}
          >
            Gastar {ae}: mais uma ação
          </button>
        )}
      </div>
    </Mod>
  );
}
export const Registro = () => {
  const { f } = useApp(),
    s = f!;
  return (
    <Info t="Rolagens">
      {s.reg?.length ? s.reg.map((q, i) => <p key={i}>{q}</p>) : <p>Nenhuma ainda.</p>}
    </Info>
  );
};
