/* Ferramentas do mestre: montar encontro, NPC e clima da cena. */
import { useMemo, useState } from 'react';
import { OFI } from './oficiais';
import { CRI, CRM, CRO, CRV } from './prontos';
import { CRL } from './monstros-livro';
import { CRY } from './monstros-umbral';
import { corU, poeC, type C, type S } from './tipos';
import { acha } from './gente';
import { Rosto } from './Rosto';
import { FAI, agN, ajusta, faixaR, joga, luta, quantas, type Lut } from './simula';
import {
  CAM,
  ERAS,
  FORC,
  fichaN,
  gravaN,
  sorteia,
  tiraN,
  troca1,
  useNpcs,
  type Era,
  type Npc,
} from './npc';
import { CLIMAS, type Clima } from './clima';
import { askConfirm } from './askDialog';
import { Busca, Fd, IB, Info, Ln, Mod, Pn, Ps, Ric, Seg, Tg, Tx, cvar, hit, useApp } from './ui';
export const TODAS = [...CRO, ...CRV, ...CRL, ...CRI, ...CRM, ...CRY];
let aba: 'enc' | 'npc' | 'cli' = 'enc';
export const abaFer = (a: typeof aba) => {
  aba = a;
};
export function Ferramentas() {
  const [a, setA] = useState(aba);
  return (
    <>
      <Seg
        o={
          [
            ['enc', 'Encontro'],
            ['npc', 'NPC'],
            ['cli', 'Clima'],
          ] as const
        }
        v={a}
        on={(v) => {
          aba = v;
          setA(v);
        }}
      />
      {a === 'enc' ? <Encontro /> : a === 'npc' ? <Npcs /> : <ClimaP />}
    </>
  );
}
/* ---------- encontro ---------- */
interface It {
  k: string;
  n: number;
  c: C;
}
interface Gp {
  k: string;
  s: S;
}
const G0: { ds: 'cena' | 'nivel' | 'fichas'; q: number; nv: number; it: It[]; gp: Gp[] } = {
  ds: 'nivel',
  q: 4,
  nv: 2,
  it: [],
  gp: [],
};
const pc = (n: number) => `${Math.round(n * 100)}%`;
function PegaC({ on }: { on: (c: C) => void }) {
  const { lista, close, toast } = useApp(),
    [q, setQ] = useState(''),
    l = [...lista().flatMap((z) => (z.f.t === 'c' ? [z.f] : [])), ...TODAS];
  return (
    <Mod
      t="Somar criatura"
      w={860}
      foot={
        <button className="b p gr" onClick={close}>
          Pronto
        </button>
      }
    >
      <div className="grid gap-4">
        <Busca v={q} on={setQ} />
        <div className="opl ogf">
          {l
            .filter((c) => hit(q, c.nome, c.ele, c.cat))
            .map((c, i) => (
              <button
                key={i}
                style={cvar(corU(c))}
                onClick={() => {
                  on(c);
                  toast(`Mais um: ${c.nome || 'criatura'}`);
                }}
              >
                <Rosto i={c.img} s={56} />
                <span>
                  <b>{c.nome || 'Sem nome'}</b>
                  <small>
                    {[
                      c.nv ? `Nível ${c.nv}` : c.cat,
                      c.ele,
                      c.pvM > 900 ? 'Não dá para ferir' : `PV ${c.pvM}`,
                    ].join(', ')}
                  </small>
                </span>
              </button>
            ))}
        </div>
      </div>
    </Mod>
  );
}
function PegaA({ v0, on }: { v0: Gp[]; on: (g: Gp[]) => void }) {
  const { lista, close } = useApp(),
    [v, setV] = useState(v0),
    bt = (k: string, s: S) => {
      const o = v.some((q) => q.k === k);
      return (
        <button
          key={k}
          type="button"
          className={o ? 'on' : ''}
          aria-pressed={o}
          style={cvar(corU(s))}
          onClick={() => setV(o ? v.filter((q) => q.k !== k) : [...v, { k, s }])}
        >
          <Rosto i={s.img} s={48} />
          <span>
            <b>{s.nome || 'Sem nome'}</b>
            <small>
              Nível {s.nv}, PV {s.pvM}
            </small>
          </span>
        </button>
      );
    },
    m = lista().flatMap((z) => (z.f.t === 'a' ? [[z.id, z.f] as [string, S]] : []));
  return (
    <Mod
      t="Quem vai"
      w={860}
      foot={
        <button
          className="b p gr"
          onClick={() => {
            on(v);
            close();
          }}
        >
          {v.length ? `Usar ${v.length}` : 'Pronto'}
        </button>
      }
    >
      <div className="grid gap-4">
        {m.length > 0 && (
          <>
            <h3>Suas fichas</h3>
            <div className="opl ogf">{m.map(([k, s]) => bt(k, s))}</div>
          </>
        )}
        {OFI.map((g) => (
          <div key={g.t} className="grid gap-2">
            <h3>{g.t}</h3>
            <div className="opl ogf">{g.l.map((s) => bt(g.t + s.nome, s))}</div>
          </div>
        ))}
      </div>
    </Mod>
  );
}
function Encontro() {
  const app = useApp(),
    { open, setMesa, toast, mesa } = app,
    [e, setE0] = useState(G0),
    setE = (o: Partial<typeof G0>) => {
      Object.assign(G0, e, o);
      setE0({ ...e, ...o });
    },
    [z, setZ] = useState(0),
    cena = mesa.pt.filter((p) => !p.cr),
    soma = (c: C) => {
      const i = G0.it.find((q) => q.k === c.nome),
        it = i
          ? G0.it.map((q) => (q === i ? { ...q, n: Math.min(12, q.n + 1) } : q))
          : [...G0.it, { k: c.nome, n: 1, c }];
      G0.it = it;
      setE0((x) => ({ ...x, it }));
    };
  const A = useMemo(
      (): Lut[] =>
        e.ds === 'nivel'
          ? Array.from({ length: e.q }, () => agN(e.nv))
          : e.ds === 'fichas'
            ? e.gp.map((q) => luta(q.s))
            : cena.map((p) => {
                const { f } = acha(app, p);
                return f ? luta(f) : { ...agN(1), n: p.n, pv: p.pvM, pd: p.pdM };
              }),
      [e, mesa.pt],
    ),
    B = useMemo(
      () =>
        e.it.flatMap((q) => {
          const l = luta(q.c);
          return Array.from({ length: q.n }, () => l);
        }),
      [e.it],
    ),
    im = e.it.filter((q) => q.c.pvM > 900);
  const r = useMemo(() => (A.length && B.length && !im.length ? joga(A, B, 500) : null), [A, B, z]),
    fx = r ? faixaR(r, A.length) : 0,
    dc = useMemo(() => {
      if (!r || fx === 1) return '';
      const m = ajusta(A, B),
        um = e.it.length === 1 ? e.it[0] : null;
      if (fx > 1)
        return m && m < 1
          ? `Para ficar justo, tire PV: ${e.it.map((q) => `${q.c.nome} com ${Math.max(1, Math.round(q.c.pvM * m))}`).join(', ')}.`
          : 'Nem com menos PV fica justo: o dano é alto demais. Dê ao grupo um *plano*, uma saída ou o ponto fraco.';
      if (m && m > 1)
        return `Para ficar justo, dê mais PV: ${e.it.map((q) => `${q.c.nome} com ${Math.round(q.c.pvM * m)}`).join(', ')}.`;
      const k = um ? quantas(A, B[0]) : 0;
      return um && k > um.n
        ? `Sozinha ela não aguenta o grupo todo. Com *${k} iguais*, a luta fica séria.`
        : 'O grupo é forte demais para isso. Some outra criatura.';
    }, [r]);
  return (
    <Pn
      t="Montar encontro"
      v={0}
      i={() =>
        open(
          <Info t="Como a conta é feita">
            <p>
              O app joga essa luta 500 vezes, com as regras dos playtests: dificuldade 7, as três
              fases, o dano no fim de cada fase, redução de dano e armadura.
            </p>
            <p>
              Os agentes batem em quem tem menos PV, gastam PD quando dá, e em uma a cada quatro
              rodadas fazem outra coisa. As criaturas escolhem o alvo no sorteio.
            </p>
            <p>
              Ele não conta ponto fraco, ritual de controle, quem age duas vezes, terreno nem plano
              esperto. Serve como ponto de partida, e a mesa sempre muda o resultado.
            </p>
          </Info>,
        )
      }
    >
      <div className="grid gap-6">
        <div className="grid gap-3">
          <h3>O grupo</h3>
          <Seg
            o={[
              ['nivel', 'Por nível'],
              ['fichas', 'Escolher fichas'],
              ...(cena.length ? [['cena', 'Quem está na cena'] as const] : []),
            ]}
            v={e.ds}
            on={(ds) => setE({ ds })}
          />
          {e.ds === 'nivel' ? (
            <div className="lin">
              <Ps l="Quantos" v={e.q} a={1} b={8} on={(q) => setE({ q })} />
              <Ps l="Nível" v={e.nv} a={1} b={10} on={(nv) => setE({ nv })} />
            </div>
          ) : e.ds === 'fichas' ? (
            <div className="lin ali">
              {e.gp.map((q) => (
                <span key={q.k} className="ch on">
                  {q.s.nome || 'Sem nome'}
                </span>
              ))}
              <button
                className="b s p"
                onClick={() => open(<PegaA v0={e.gp} on={(gp) => setE({ gp })} />)}
              >
                {e.gp.length ? 'Mudar' : 'Escolher fichas'}
              </button>
            </div>
          ) : (
            <p>{cena.map((p) => p.n).join(', ') || 'Ninguém na cena.'}</p>
          )}
        </div>
        <div className="grid gap-3">
          <h3>Contra</h3>
          {e.it.map((q) => (
            <div key={q.k} className="enl" style={cvar(corU(q.c))}>
              <Rosto i={q.c.img} s={52} />
              <span className="ent">
                <b>{q.c.nome || 'Sem nome'}</b>
                <small>
                  {q.c.pvM > 900 ? 'Não dá para ferir' : `PV ${q.c.pvM}`}
                  {q.c.nv ? `, nível ${q.c.nv}` : ''}
                </small>
              </span>
              <Ps
                l={`Quantas ${q.c.nome}`}
                h
                v={q.n}
                a={1}
                b={12}
                on={(n) => setE({ it: e.it.map((y) => (y === q ? { ...q, n } : y)) })}
              />
              <IB
                n="x"
                s={17}
                t={`Tirar ${q.c.nome}`}
                on={() => setE({ it: e.it.filter((y) => y !== q) })}
              />
            </div>
          ))}
          <div>
            <button className="b p" onClick={() => open(<PegaC on={soma} />)}>
              Somar criatura
            </button>
          </div>
        </div>
        {im.length > 0 && (
          <p className="cta ru">
            {im[0].c.nome} não pode ser ferido. Contra ele, a cena é de fuga, não de luta.
          </p>
        )}
        {r && (
          <div className="enr" style={cvar(FAI[fx][1])}>
            <h3>{FAI[fx][0]}</h3>
            <p>{FAI[fx][2]}</p>
            <dl>
              <div>
                <dt>O grupo vence</dt>
                <dd>{pc(r.v)}</dd>
              </div>
              <div>
                <dt>Caem, em média</dt>
                <dd>
                  {r.q.toFixed(1).replace('.', ',')} de {A.length}
                </dd>
              </div>
              <div>
                <dt>Ninguém cai</dt>
                <dd>{pc(r.z)}</dd>
              </div>
              <div>
                <dt>Dura</dt>
                <dd>{r.r < 1.5 ? '1 rodada' : `${Math.round(r.r)} rodadas`}</dd>
              </div>
            </dl>
            {dc && (
              <div className="ric">
                <Ric t={dc} />
              </div>
            )}
            <div className="lin">
              <button
                className="b p"
                onClick={() => {
                  setMesa((m) =>
                    e.it.reduce(
                      (x, q) =>
                        Array.from({ length: q.n }).reduce<typeof m>((y) => poeC(y, q.c), x),
                      m,
                    ),
                  );
                  toast('Criaturas na aba Cena');
                }}
              >
                Pôr na cena
              </button>
              <button className="b" onClick={() => setZ(z + 1)}>
                Jogar de novo
              </button>
            </div>
          </div>
        )}
        {!e.it.length && (
          <p className="di">
            Some uma criatura para ver se a luta é fácil, justa, difícil ou mortal.
          </p>
        )}
      </div>
    </Pn>
  );
}
/* ---------- npc ---------- */
let nAtual: Npc | null = null;
function Npcs() {
  const { setMesa, toast, nova } = useApp(),
    gs = useNpcs(),
    [era, setEra] = useState<Era>(nAtual?.era ?? 'm'),
    [n, setN0] = useState<Npc>(() => (nAtual ??= sorteia('m'))),
    setN = (x: Npc) => {
      nAtual = x;
      setN0(x);
    },
    sal = gs.some((q) => q.id === n.id),
    muda = (x: Npc) => {
      setN(x);
      if (sal) gravaN(x);
    };
  return (
    <>
      <Pn
        t="Gerar NPC"
        v={1}
        end={
          <button className="b s p" onClick={() => setN(sorteia(era))}>
            Sortear outro
          </button>
        }
      >
        <div className="grid gap-4">
          <Seg
            o={ERAS}
            v={era}
            on={(v) => {
              setEra(v);
              setN(sorteia(v));
            }}
          />
          <div className="npf">
            {CAM.map(([k, t]) => (
              <div key={k}>
                <Fd l={t} c="flex-1">
                  <Tx
                    area={k !== 'n' && k !== 'o'}
                    rows={2}
                    v={n[k]}
                    maxLength={k === 'n' ? 60 : k === 'o' ? 80 : 300}
                    on={(v) => muda({ ...n, [k]: v })}
                  />
                </Fd>
                <IB
                  n="sorte"
                  s={18}
                  t={`Sortear outro: ${t.toLowerCase()}`}
                  on={() => muda(troca1(n, k))}
                />
              </div>
            ))}
          </div>
          <div>
            <p className="lab">Se virar briga</p>
            <div className="opl">
              {FORC.map(([a, x], i) => (
                <button
                  key={a}
                  type="button"
                  className={n.p === i ? 'on' : ''}
                  aria-pressed={n.p === i}
                  onClick={() => muda({ ...n, p: i })}
                >
                  <b>{a}</b>
                  <small>{x}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="lin">
            <button
              className="b p"
              disabled={sal}
              onClick={() =>
                toast(gravaN(n) ? 'NPC guardado' : 'Sem espaço no aparelho para guardar')
              }
            >
              {sal ? 'Guardado' : 'Guardar'}
            </button>
            <button
              className="b"
              onClick={() => {
                setMesa((m) => poeC(m, fichaN(n)));
                toast(`${n.n} na cena`);
              }}
            >
              Pôr na cena
            </button>
            <button className="b" onClick={() => nova(fichaN(n), false, null)}>
              Virar ficha
            </button>
          </div>
        </div>
      </Pn>
      {gs.length > 0 && (
        <Pn t="Guardados" v={2}>
          <div className="opl ogf">
            {gs.map((q) => (
              <div key={q.id} className="npg">
                <button
                  type="button"
                  className={q.id === n.id ? 'on' : ''}
                  onClick={() => {
                    setN(q);
                    setEra(q.era);
                    scrollTo({ top: 0 });
                  }}
                >
                  <span>
                    <b>{q.n || 'Sem nome'}</b>
                    <small>
                      {q.o}. {q.j}.
                    </small>
                  </span>
                </button>
                <IB
                  n="x"
                  s={16}
                  t={`Apagar ${q.n}`}
                  on={async () => {
                    if (
                      await askConfirm({
                        title: `Apagar ${q.n || 'este NPC'}?`,
                        confirmLabel: 'Apagar',
                        danger: true,
                      })
                    )
                      tiraN(q.id);
                  }}
                />
              </div>
            ))}
          </div>
        </Pn>
      )}
    </>
  );
}
/* ---------- clima ---------- */
const CS: ['v' | 'o' | 'h' | 'e', string][] = [
  ['v', 'O que se vê'],
  ['o', 'O que se ouve'],
  ['h', 'O cheiro'],
  ['e', 'Efeito, se quiser usar'],
];
function ClimaP() {
  const { mesa: m, setMesa, toast } = useApp(),
    c = m.cl,
    S = (o: Partial<Clima & { j: boolean }>) =>
      setMesa((x) => ({
        ...x,
        cl: { ...(x.cl ?? { n: '', c: '#8d9aa6', v: '', o: '', h: '', e: '', j: true }), ...o },
      }));
  return (
    <>
      <Pn
        t={c ? `Agora: ${c.n || 'clima da cena'}` : 'Clima da cena'}
        v={0}
        end={
          c && (
            <button className="b s" onClick={() => setMesa((x) => ({ ...x, cl: null }))}>
              Tirar
            </button>
          )
        }
      >
        {c ? (
          <div className="grid gap-3" style={cvar(c.c)}>
            <Fd l="Nome">
              <Tx v={c.n} maxLength={60} on={(n) => S({ n })} />
            </Fd>
            <div className="npf">
              {CS.map(([k, t]) => (
                <Fd key={k} l={t}>
                  <Tx area rows={2} v={c[k]} maxLength={400} on={(v) => S({ [k]: v })} />
                </Fd>
              ))}
            </div>
            <Tg
              l="Mostrar aos jogadores"
              x="O que se vê, ouve e cheira. O efeito fica só com você"
              v={c.j}
              on={(j) => S({ j })}
            />
          </div>
        ) : (
          <div className="grid gap-3">
            <p className="di">
              Escolha um abaixo e mude o que quiser. Ele aparece no alto da Cena e na tela dos
              jogadores.
            </p>
            <div>
              <button className="b s" onClick={() => S({ n: 'Clima da cena' })}>
                Escrever do zero
              </button>
            </div>
          </div>
        )}
      </Pn>
      {CLIMAS.map(([g, l], i) => (
        <Pn key={g} t={g} v={(i + 1) % 4}>
          <div className="opl folg">
            {l.map((q) => (
              <button
                key={q.n}
                type="button"
                style={cvar(q.c)}
                className={c?.n === q.n ? 'on' : ''}
                onClick={() => {
                  S({ ...q });
                  toast(`${q.n} na cena`);
                  scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <b>{q.n}</b>
                <small>{q.v}</small>
              </button>
            ))}
          </div>
        </Pn>
      ))}
    </>
  );
}
/** O clima no alto da cena, para o mestre. */
export function ClimaC({ ir }: { ir?: () => void }) {
  const {
    mesa: { cl: c },
  } = useApp();
  return c ? (
    <div className="clc" style={cvar(c.c)}>
      <div>
        <b>{c.n || 'Clima'}</b>
        {ir && (
          <button type="button" className="lk" onClick={ir}>
            Mudar
          </button>
        )}
      </div>
      <p>{[c.v, c.o, c.h].filter(Boolean).join(' ')}</p>
      {c.e && (
        <div className="ric">
          <Ric t={`*Efeito:* ${c.e}`} />
        </div>
      )}
    </div>
  ) : ir ? (
    <div>
      <button type="button" className="b s" onClick={ir}>
        <Ln n="arv" s={18} />
        Pôr clima na cena
      </button>
    </div>
  ) : null;
}
