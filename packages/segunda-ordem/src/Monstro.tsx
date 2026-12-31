/* Criar criatura sem ordem nenhuma: peças soltas, e a folha do lado que responde ao toque. */
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PER, TAG, type Dd } from './base';
import { folhaDe } from './folhas';
import { UMB } from './dados-umbral';
import { CRI, CRM, CRO, CRV, ICR, UNI, forca, uniC } from './prontos';
import { AME, AMT } from './dados-casa';
import {
  corE,
  etiq,
  nP,
  nomeEn,
  poeH,
  uid,
  usaP,
  vaziaC,
  type Ac,
  type C,
  type Hx,
  type Px,
} from './tipos';
import { Gal, PARTES, mover } from './Editor';
import { MOL, OFL, PEL } from './mini';
import { EscEl, EscEl2 } from './Elem';
import { Selo, corDe } from './Elem';
import { Escala } from './Escala';
import { Epoca, Tipos } from './Epoca';
import { Escolhe, Rich } from './Habs';
import { ERit } from './Rit';
import { CriaUn } from './Unica';
import { RascC, poeRC, useRC } from './Rascunho';
import { Cenarios } from './Cena';
import { Vence } from './Vence';
import { semOc, useVeo } from './Ocultas';
import { Rosto } from './Rosto';
import { CRL } from './monstros-livro';
import { CRY } from './monstros-umbral';
import {
  Busca,
  Dado,
  Esc,
  EscD,
  Etq,
  Fd,
  FolhaV,
  IB,
  Ln,
  Mod,
  Ps,
  Ric,
  Seg,
  Tg,
  Tx,
  cvar,
  hit,
  useApp,
} from './ui';
const D6: readonly Dd[] = [4, 6, 8, 10, 12, 20],
  cheia = (c: C): C => ({
    ...c,
    pv: c.fas[0]?.pv ?? c.pvM,
    pvM: c.fas[0]?.pv ?? c.pvM,
    pd: c.pdM,
    fn: 0,
  });
type Aba = 'ideia' | 'pecas' | 'corpo' | 'folha';
export function CriaC() {
  const d = useRC(),
    app = useApp();
  useEffect(() => {
    if (!d) poeRC({ f: vaziaC(), k: 'c', p: 0 });
  }, [d]);
  return d ? (
    <RascC>
      <Monstro
        fim={() => {
          const c = d.f;
          poeRC(null);
          app.nova(cheia(c), false, null);
        }}
      />
    </RascC>
  ) : null;
}
/** Peças de habilidade com um começo de texto. t '-' não mostra etiqueta. */
const MOD: [string, string, string, Partial<Hx>][] = [
  [
    'Aura',
    'Muda quem fica perto',
    'Quem está em *alcance curto* perde [4] PD no fim da rodada.',
    {},
  ],
  ['Fraqueza', 'O que funciona contra ela', 'Leva *o dobro* de dano de *fogo*.', { t: '-' }],
  ['Resistência', 'O que não funciona', 'Bala comum causa só *RB*.', { t: '-' }],
  [
    'Medidor',
    'Uma barra que enche',
    'Enche um espaço quando *alguém grita*. Cheio, ela *age duas vezes*.',
    { t: '-', bar: { v: 0, m: 4 } },
  ],
  ['Tática', 'Como ela pensa', 'Vai primeiro em quem está *sozinho*.', { t: '-' }],
  [
    'O lugar',
    'Uma regra do cenário',
    'Enquanto ela estiver aqui, *nenhuma luz* passa de dois metros.',
    { t: '-' },
  ],
  ['Última vontade', 'O que faz ao cair', 'Quando chega a 0 PV, age *mais uma vez*.', {}],
  ['Bloco livre', 'Título e texto, só isso', '', { t: '-' }],
];
interface Pc {
  k: string;
  ic: string;
  r: string;
  n: string;
  tag?: string;
  c: () => ReactNode;
  tira: () => void;
  anda?: (d: number) => void;
  no?: [boolean, boolean];
}
function Copia({ poe }: { poe: (c: C) => void }) {
  const { lista, close } = useApp(),
    [un, setUn] = useState<'' | 'o' | 'm'>(''),
    [q, setQ] = useState(''),
    veo = useVeo(),
    l = useMemo(
      () => [
        ...semOc(lista(), veo)
          .map((z) => z.f)
          .filter((f): f is C => f.t === 'c'),
        ...CRO,
        ...CRV,
        ...CRL,
        ...CRI,
        ...CRM,
        ...CRY,
      ],
      [veo],
    );
  return (
    <Mod t="Começar de outra" w={860}>
      <div className="grid gap-4">
        <p className="di">Copia tudo. O nome que você já escreveu fica.</p>
        <Busca v={q} on={setQ} />
        <Seg o={UNI} v={un} on={setUn} />
        <div className="opl ogf">
          {l
            .filter((c) => (!un || uniC(c) === un) && hit(q, c.nome, c.ele, c.cat, c.desc))
            .map((c, i) => (
              <button
                key={i}
                type="button"
                style={cvar(corE(c.ele))}
                onClick={() => {
                  poe(c);
                  close();
                }}
              >
                <Rosto i={c.img} s={60} />
                <span>
                  <b>{c.nome}</b>
                  <small>
                    {c.cat}, {c.ele}, PV {c.pvM}
                  </small>
                </span>
              </button>
            ))}
        </div>
      </div>
    </Mod>
  );
}
function Ideias({ poe }: { poe: (nome: string, desc: string, ele: string) => void }) {
  const { close } = useApp();
  return (
    <Mod t="Ideias do Mysterium" w={860}>
      <div className="grid gap-5">
        {UMB.filter((u) => u.cr.length).map((u) => (
          <section key={u.n} style={cvar(corDe(u.n))} className="grid gap-2">
            <h3 className="lin nw">
              <Selo e={u.n} s={34} />
              {u.n}
            </h3>
            <div className="opl folg">
              {u.cr.map(([a, b]) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => {
                    poe(a, b, u.n);
                    close();
                  }}
                >
                  <b>{a}</b>
                  <small>{b}</small>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Mod>
  );
}
function Prontas({ poe, hb }: { poe: (a: Ac) => void; hb: (h: Hx) => void }) {
  const { close, open } = useApp();
  return (
    <Mod t="Peças prontas" w={820}>
      <div className="grid gap-4">
        <section>
          <h3 className="mb-2">Ações</h3>
          <div className="opl folg">
            {ICR.ac.map(([n, t, x]) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  poe({ id: uid(), n, t, x });
                  close();
                }}
              >
                <b>{n}</b>
                <span className="ric">
                  <Ric t={x} />
                </span>
              </button>
            ))}
          </div>
        </section>
        {AMT.map((t, i) => (
          <section key={t}>
            <h3 className="mb-2">Habilidades: {t.toLowerCase()}</h3>
            <div className="opl folg">
              {AME.filter((q) => q.a === i).map((q) => (
                <button
                  key={q.k}
                  type="button"
                  onClick={() => {
                    hb(poeH(q));
                    close();
                  }}
                >
                  <b>{q.n}</b>
                  <small>{q.t}</small>
                  <span className="ric">
                    <Ric t={q.x} />
                    {q.ap && <Ric t={`*Aprimorada.* ${q.ap}`} />}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
        <p className="di">As habilidades são homebrew, adaptadas do VULCAN.</p>
        <button type="button" className="b jsf" onClick={() => open(<Escolhe />)}>
          Ver habilidades prontas
        </button>
      </div>
    </Mod>
  );
}
function Monstro({ fim }: { fim: () => void }) {
  const { up, undo, open } = useApp(),
    c = useRC()!.f,
    setC = (g: (q: C) => C) => up('', (q) => g(q as C)),
    m = (x: Partial<C>) => setC((q) => ({ ...q, ...x })),
    [aba, setAba] = useState<Aba>('ideia'),
    [ab, setAb] = useState(''),
    topo = useRef<HTMLDivElement>(null),
    v = useDeferredValue(c),
    fo = useMemo(() => folhaDe(v, 'frente'), [v]);
  const vai = (a: Aba, k = '') => {
    setAba(a);
    if (k) setAb(k);
    setTimeout(
      () =>
        (k ? document.getElementById(`pc-${k}`) : topo.current)?.scrollIntoView({
          block: k ? 'center' : 'start',
          behavior: 'smooth',
        }),
      60,
    );
  };
  const toca = (a: string) => {
    const [k, w] = a.split(':');
    if (k === 'ac') vai('pecas', w);
    else if (k === 'hab')
      w?.startsWith('px_')
        ? vai('pecas', w.slice(3))
        : w?.startsWith('rit_')
          ? vai('pecas', 'rit')
          : vai('pecas', w);
    else if (k === 'bar') vai('pecas', w);
    else if (k === 'est' || k === 'en') vai('pecas', k);
    else if (['pv', 'pd', 'at', 'per', 'pericias', 'fase'].includes(k)) vai('corpo');
    else if (k === 'img') vai('folha');
    else vai('ideia');
  };
  const copia = (o: C) =>
    setC((q) => ({ ...structuredClone(o), nome: q.nome || `${o.nome} (cópia)`, ori: '' }));
  /* ---- peças ---- */ const poeAc = (o: Partial<Ac>) => {
      const n: Ac = { id: uid(), n: '', t: '', x: '', ...o };
      setC((q) => ({ ...q, ac: [...q.ac, n] }));
      vai('pecas', n.id);
    },
    poeHb = (h: Hx) => {
      setC((q) => ({ ...q, hab: [...q.hab, h] }));
      vai('pecas', h.id);
    },
    AC = (id: string, x: Partial<Ac>) =>
      m({ ac: c.ac.map((q) => (q.id === id ? { ...q, ...x } : q)) }),
    HB = (id: string, x: Partial<Hx>, sem?: 'bar' | 't') =>
      m({
        hab: c.hab.map((q) => {
          if (q.id !== id) return q;
          const n = { ...q, ...x };
          if (sem) delete n[sem];
          return n;
        }),
      }),
    PX = (id: string, x: Partial<Px>) =>
      m({ px: c.px.map((q) => (q.id === id ? { ...q, ...x } : q)) }),
    temEst = c.est.some(Boolean);
  const [extra, setEx] = useState<string[]>([]),
    liga = (k: string) => {
      setEx((l) => [...new Set([...l, k])]);
      vai('pecas', k);
    },
    desl = (k: string) => setEx((l) => l.filter((q) => q !== k));
  const per = PER.filter((p) => usaP(c, p[0])),
    atr = (['f', 'm', 'e'] as const).map(
      (k) => [k, c.rot[k] || { f: 'Físico', m: 'Mente', e: 'Emoção' }[k]] as const,
    );
  const L: Pc[] = [
    ...c.ac.map((q, i): Pc => ({
      k: q.id,
      ic: 'ac',
      r: q.f === 'r' ? 'Reação' : 'Ação',
      n: q.n,
      tira: () => m({ ac: c.ac.filter((z) => z.id !== q.id) }),
      anda: (d) => m({ ac: mover(c.ac, i, d) }),
      no: [!i, i === c.ac.length - 1],
      c: () => (
        <>
          <Fd l="Nome">
            <Tx v={q.n} on={(n) => AC(q.id, { n })} placeholder="Garras" maxLength={60} />
          </Fd>
          <div className="g2">
            <Fd l="Teste">
              <select
                value={q.t}
                onChange={(e) => {
                  const t = e.target.value;
                  m({
                    ac: c.ac.map((z) => (z.id === q.id ? { ...z, t } : z)),
                    ...(t in c.per && c.per[t] === 4 ? { per: { ...c.per, [t]: 6 as Dd } } : {}),
                  });
                }}
              >
                <option value="">Sem teste</option>
                {per.map((p) => (
                  <option key={p[0]} value={p[0]}>
                    {nP(c, p[0])} (d{c.per[p[0]] ?? 4})
                  </option>
                ))}
                {c.px.map((p) => (
                  <option key={p.id} value={'x_' + p.id}>
                    {p.n || 'Perícia nova'} (d{p.d})
                  </option>
                ))}
              </select>
            </Fd>
            <Fd l="Quando, na rodada">
              <select
                value={q.f ?? ''}
                onChange={(e) =>
                  m({
                    ac: c.ac.map((y) => {
                      if (y.id !== q.id) return y;
                      const n = { ...y };
                      delete n.f;
                      return e.target.value ? { ...n, f: e.target.value } : n;
                    }),
                  })
                }
              >
                <option value="">Pelo teste</option>
                <option value="g">Ações gerais</option>
                <option value="d">De longe</option>
                <option value="c">De perto</option>
                <option value="r">Reação</option>
              </select>
            </Fd>
          </div>
          <Rich v={q.x} on={(x) => AC(q.id, { x })} />
        </>
      ),
    })),
    ...c.hab.map((q, i): Pc => ({
      k: q.id,
      ic: q.un ? 'fav' : q.bar ? 'prog' : 'hab',
      r: q.un ? 'Habilidade única' : q.bar ? 'Medidor' : q.t === '-' ? 'Bloco' : 'Habilidade',
      n: q.n,
      tag: etiq(q),
      tira: () => m({ hab: c.hab.filter((z) => z.id !== q.id) }),
      anda: (d) => m({ hab: mover(c.hab, i, d) }),
      no: [!i, i === c.hab.length - 1],
      c: () => (
        <>
          <Fd l="Título">
            <Tx
              v={q.n}
              on={(n) => HB(q.id, { n })}
              placeholder="Escreva o que quiser"
              maxLength={60}
            />
          </Fd>
          <Rich v={q.x} on={(x) => HB(q.id, { x })} />
          <Esc
            l="Etiqueta"
            o={[
              ['-', 'Nenhuma'],
              ['', 'A ficha decide'],
              ...TAG.map((t) => [t, t] as [string, string]),
            ]}
            v={q.t ?? ''}
            on={(t) => (t ? HB(q.id, { t }) : HB(q.id, {}, 't'))}
          />
          <Tg
            l="Tem espaços para marcar"
            x="Aparecem na folha, e cada toque enche um"
            v={!!q.bar}
            on={(on) => (on ? HB(q.id, { bar: { v: 0, m: 4 } }) : HB(q.id, {}, 'bar'))}
          />
          {q.bar && (
            <Ps
              l="Quantos espaços"
              v={q.bar.m}
              a={1}
              b={12}
              on={(n) => HB(q.id, { bar: { m: n, v: Math.min(q.bar!.v, n) } })}
            />
          )}
        </>
      ),
    })),
    ...c.px.map((q): Pc => ({
      k: q.id,
      ic: 'per',
      r: 'Perícia dela',
      n: q.n,
      tag: `d${q.d}`,
      tira: () => m({ px: c.px.filter((z) => z.id !== q.id) }),
      c: () => (
        <>
          <Fd l="Nome">
            <Tx
              aria-label="Nome da perícia"
              v={q.n}
              on={(n) => PX(q.id, { n })}
              placeholder="Rastejar, Imitar voz, Cavar"
              maxLength={40}
            />
          </Fd>
          <EscD l={q.n || 'Perícia nova'} v={q.d} o={D6} on={(d) => PX(q.id, { d })} />
          <Esc l="Soma com" o={atr} v={q.a} on={(a) => PX(q.id, { a })} />
          <Fd l="O que ela faz com isso">
            <Tx
              area
              rows={2}
              v={q.x ?? ''}
              on={(x) => PX(q.id, { x })}
              placeholder="Anda pela parede e pelo teto sem fazer barulho."
              maxLength={240}
            />
          </Fd>
        </>
      ),
    })),
    ...(temEst || extra.includes('est')
      ? [
          {
            k: 'est',
            ic: 'est',
            r: 'Plano',
            n: 'O que ela faz a cada rodada',
            tira: () => {
              m({ est: ['', '', ''] });
              desl('est');
            },
            c: () => (
              <>
                {c.est.map((q, i) => (
                  <div key={i} className="lin nw">
                    <Tx
                      aria-label={`Rodada ${i + 1}`}
                      placeholder={`Rodada ${i + 1}: observa e copia`}
                      v={q}
                      on={(x) => m({ est: c.est.map((z, j) => (j === i ? x : z)) })}
                    />
                    <IB
                      n="x"
                      s={16}
                      t="Tirar rodada"
                      on={() => m({ est: c.est.filter((_, j) => j !== i) })}
                    />
                  </div>
                ))}
                {c.est.length < 6 && (
                  <button
                    type="button"
                    className="b s jsf"
                    onClick={() => m({ est: [...c.est, ''] })}
                  >
                    Mais uma rodada
                  </button>
                )}
                <p className="di">Depois da última, volta para a primeira.</p>
              </>
            ),
          } satisfies Pc,
        ]
      : []),
    ...(c.en || extra.includes('en')
      ? [
          {
            k: 'en',
            ic: 'olho',
            r: nomeEn(c),
            n: c.en.replace(/\*/g, '').slice(0, 60),
            tira: () => {
              m({ en: '' });
              desl('en');
            },
            c: () => <Vence c={c} m={m} />,
          } satisfies Pc,
        ]
      : []),
    ...(c.rit.length || extra.includes('rit')
      ? [
          {
            k: 'rit',
            ic: 'rit',
            r: 'Rituais',
            n: c.rit.map((q) => q.n || 'Ritual').join(', '),
            tira: () => {
              m({ rit: [] });
              desl('rit');
            },
            c: () => <ERit />,
          } satisfies Pc,
        ]
      : []),
    ...(c.it.length || extra.includes('it')
      ? [
          {
            k: 'it',
            ic: 'itens',
            r: 'Itens',
            n: c.it
              .map((q) => q.n)
              .filter(Boolean)
              .join(', '),
            tira: () => {
              m({ it: [] });
              desl('it');
            },
            c: () => <PARTES.itens />,
          } satisfies Pc,
        ]
      : []),
    ...(c.hist || c.secT || c.secX || extra.includes('hist')
      ? [
          {
            k: 'hist',
            ic: 'costas',
            r: 'Costas da folha',
            n: 'História e segredo',
            tira: () => {
              m({ hist: '', secT: '', secX: '' });
              desl('hist');
            },
            c: () => <PARTES.costas />,
          } satisfies Pc,
        ]
      : []),
  ];
  const fases = (n: number) => {
      const l = c.fas.slice(0, n);
      while (l.length < n)
        l.push({
          pv: l.length ? Math.max(1, l[l.length - 1].pv) : c.pvM,
          d: l.length ? (D6[Math.min(4, l.length)] as Dd) : 0,
        });
      m({ fas: n > 1 ? l : [], fn: 0 });
    },
    P = (k: string, d: Dd) => m({ per: { ...c.per, [k]: d } }),
    tem = per.filter((p) => (c.per[p[0]] ?? 4) > 4),
    nao = per.filter((p) => (c.per[p[0]] ?? 4) <= 4);
  const pal: [string, string, string, () => void][] = [
    ['olho', nomeEn(c), 'O que derrota ela', () => liga('en')],
    [
      'ac',
      'Ataque de perto',
      'Garra, faca, mordida',
      () => poeAc({ n: 'Garras', t: 'luta', x: 'Dano *RA+2*.', f: 'c' }),
    ],
    [
      'ac',
      'Ataque de longe',
      'Cuspe, tiro, espinho',
      () => poeAc({ n: 'Arremesso', t: 'pont', x: 'Dano *RB+2*.', f: 'd' }),
    ],
    ['corre', 'Outra ação', 'Qualquer coisa que ela faz', () => poeAc({ f: 'g' })],
    [
      'volta',
      'Reação',
      'Responde a alguém',
      () => poeAc({ n: 'Revide', x: 'Quando leva dano de perto, devolve [4] de dano.', f: 'r' }),
    ],
    ['hab', 'Habilidade', 'Sempre ligada, ou com custo', () => poeHb({ id: uid(), n: '', x: '' })],
    ['fav', 'Habilidade única', 'Só ela tem', () => open(<CriaUn f={c} poe={poeHb} />)],
    ...MOD.map(([n, r, x, o]): [string, string, string, () => void] => [
      o.bar ? 'prog' : n === 'Bloco livre' ? 'costas' : 'hab',
      n,
      r,
      () => poeHb({ id: uid(), n: n === 'Bloco livre' ? '' : n, x, ...o }),
    ]),
    [
      'per',
      'Perícia dela',
      'Com dado e explicação',
      () => {
        const n: Px = { id: uid(), n: '', a: 'f', d: 8, x: '' };
        setC((q) => ({ ...q, px: [...q.px, n] }));
        vai('pecas', n.id);
      },
    ],
    ['est', 'Plano por rodada', 'O que faz em cada uma', () => liga('est')],
    ['rit', 'Ritual', 'Pronto ou seu', () => liga('rit')],
    ['itens', 'Item', 'Carrega ou deixa cair', () => liga('it')],
    ['costas', 'História e segredo', 'Vai nas costas', () => liga('hist')],
  ];
  return (
    <div className="mstc" style={cvar(corE(c.ele))} ref={topo}>
      <section className="mstn">
        <Selo e={c.ele} s={64} />
        <Tx
          aria-label="Nome da criatura"
          v={c.nome}
          on={(nome) => m({ nome })}
          placeholder="Nome da criatura"
          maxLength={60}
        />
        <div className="lin">
          <button type="button" className="b s" onClick={() => open(<Copia poe={copia} />)}>
            Começar de outra
          </button>
          <button
            type="button"
            className="b s"
            onClick={() =>
              open(<Ideias poe={(nome, desc, ele) => m({ nome: c.nome || nome, desc, ele })} />)
            }
          >
            Ver ideias
          </button>
          <button type="button" className="b s" onClick={undo}>
            Desfazer
          </button>
          <button
            type="button"
            className="lk"
            onClick={() => {
              setEx([]);
              poeRC({ f: vaziaC(), k: 'c', p: 0 });
            }}
          >
            Limpar
          </button>
        </div>
      </section>
      <Seg
        o={
          [
            ['ideia', 'Quem é'],
            ['pecas', `Peças (${L.length})`],
            ['corpo', 'Números'],
            ['folha', 'Folha'],
          ] as [Aba, string][]
        }
        v={aba}
        on={(a) => vai(a)}
      />
      <div className="cpg">
        <div className="cpp">
          {aba === 'ideia' && (
            <>
              <Tipos v={c.cat} on={(cat) => m({ cat })} />
              <Fd l="Como ela é">
                <Tx
                  area
                  rows={4}
                  v={c.desc}
                  on={(desc) => m({ desc })}
                  placeholder="O que os agentes veem, ouvem e cheiram"
                  maxLength={1600}
                />
              </Fd>
              <div className="lin">
                {ICR.desc.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="ch"
                    onClick={() => m({ desc: `${c.desc} ${q}.`.trim() })}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <EscEl
                v={c.ele}
                on={(ele) => m({ ele })}
                usa={(nome, desc) => m({ nome: c.nome || nome, desc })}
              />
              <EscEl2 v={c.el2} e={c.ele} on={(el2) => m({ el2 })} />
              <Escala v={c.gr} on={(gr) => m({ gr })} />
              <Ps l="Nível, se quiser. Zero não aparece" v={c.nv} on={(nv) => m({ nv })} />
              <details className="ops" open={!!c.en}>
                <summary>{nomeEn(c)}: o que derrota ela</summary>
                <div className="mt-2">
                  <Vence c={c} m={m} />
                </div>
              </details>
              <Tg
                l="Deixar escondida"
                x="Não aparece nas listas até você tocar em Escondidas"
                v={c.ocu}
                on={(ocu) => m({ ocu })}
              />
            </>
          )}
          {aba === 'pecas' && (
            <>
              <p className="di">
                Toque para pôr, na ordem que quiser e quantas vezes quiser. Nada aqui é obrigatório.
              </p>
              <div className="pal">
                {pal.map(([ic, n, r, g]) => (
                  <button key={n} type="button" onClick={g}>
                    <Ln n={ic} s={22} />
                    <span>
                      <b>{n}</b>
                      <small>{r}</small>
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="b jsf"
                onClick={() => open(<Prontas poe={poeAc} hb={poeHb} />)}
              >
                <Ln n="livro" s={19} />
                Peças prontas
              </button>
              {L.length > 0 ? (
                <div className="pcs">
                  {L.map((q) => {
                    const o = ab === q.k;
                    return (
                      <article key={q.k} id={`pc-${q.k}`} className={o ? 'on' : ''}>
                        <header>
                          <button
                            type="button"
                            className="pch"
                            aria-expanded={o}
                            onClick={() => setAb(o ? '' : q.k)}
                          >
                            <Ln n={q.ic} s={22} />
                            <span>
                              <small>
                                {q.r}
                                {q.tag ? `, ${q.tag.toLowerCase()}` : ''}
                              </small>
                              <b>{q.n || 'Sem nome'}</b>
                            </span>
                          </button>
                          {q.anda && (
                            <>
                              <IB n="sobe" s={16} t="Subir" d={q.no![0]} on={() => q.anda!(-1)} />
                              <IB n="desce" s={16} t="Descer" d={q.no![1]} on={() => q.anda!(1)} />
                            </>
                          )}
                          <IB n="x" s={17} t={`Tirar ${q.n || q.r}`} on={q.tira} />
                        </header>
                        {o && <div className="pcc">{q.c()}</div>}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="vaz">Nenhuma peça ainda.</p>
              )}
            </>
          )}
          {aba === 'corpo' && (
            <>
              <div className="lin">
                <button type="button" className="b" onClick={() => setC((q) => forca(q, -1))}>
                  Mais fraca
                </button>
                <button type="button" className="b" onClick={() => setC((q) => forca(q, 1))}>
                  Mais forte
                </button>
                <span className="di">Mexe em tudo de uma vez.</span>
              </div>
              <div>
                {atr.map(([k, n]) => (
                  <div key={k} className="cat3">
                    <b>
                      <input
                        className="nmi"
                        aria-label={`Nome de ${n}`}
                        value={c.rot[k]}
                        placeholder={{ f: 'Físico', m: 'Mente', e: 'Emoção' }[k]}
                        maxLength={14}
                        onChange={(e) => m({ rot: { ...c.rot, [k]: e.target.value } })}
                      />
                    </b>
                    <EscD l={n} o={D6} v={c.at[k]} on={(d) => m({ at: { ...c.at, [k]: d } })} />
                  </div>
                ))}
                <p className="di">Escreva em cima do nome para trocar.</p>
              </div>
              <div className="nums">
                <Ps
                  l="PV"
                  v={c.pvM}
                  a={1}
                  b={999}
                  on={(x) =>
                    m({ pvM: x, pv: x, fas: c.fas.map((q, i) => (i ? q : { ...q, pv: x })) })
                  }
                />
                <Ps l="PD" v={c.pdM} b={999} on={(x) => m({ pdM: x, pd: x })} />
                <Ps l="Redução de dano" v={c.rd} b={50} on={(rd) => m({ rd })} />
                <Ps l="Fases" v={Math.max(1, c.fas.length)} a={1} b={6} on={fases} />
              </div>
              {c.rd > 0 && (
                <Fd l="A redução vale para quê?">
                  <Tx
                    v={c.rdx}
                    on={(rdx) => m({ rdx })}
                    placeholder="Tudo, menos fogo"
                    maxLength={300}
                  />
                </Fd>
              )}
              {c.fas.length > 1 && (
                <div className="cx">
                  <p className="di">
                    Quando o PV de uma fase acaba, começa a próxima. O dado soma em todos os testes
                    dela.
                  </p>
                  {c.fas.map((q, i) => (
                    <div key={i} className="fsx">
                      <b>Fase {i + 1}</b>
                      <Ps
                        l="PV"
                        v={q.pv}
                        a={1}
                        b={999}
                        on={(pv) =>
                          m({
                            fas: c.fas.map((z, j) => (j === i ? { ...z, pv } : z)),
                            ...(i ? {} : { pv, pvM: pv }),
                          })
                        }
                      />
                      <label className="fd">
                        <span className="lab">Dado a mais</span>
                        <select
                          value={q.d}
                          onChange={(e) =>
                            m({
                              fas: c.fas.map((z, j) =>
                                j === i ? { ...z, d: Number(e.target.value) as Dd } : z,
                              ),
                            })
                          }
                        >
                          <option value={0}>Nenhum</option>
                          {[4, 6, 8, 10, 12].map((d) => (
                            <option key={d} value={d}>
                              d{d}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ))}
                </div>
              )}
              <div>
                <h3>Perícias</h3>
                {tem.map((p) => (
                  <div key={p[0]} className="cat3">
                    <b>{nP(c, p[0])}</b>
                    <EscD l={nP(c, p[0])} o={D6} v={c.per[p[0]]} on={(d) => P(p[0], d)} />
                  </div>
                ))}
                <p className="di mt-2">
                  Toque para dar uma. Escolha d4 para tirar. Para inventar uma nova, use a peça
                  Perícia dela.
                </p>
                <div className="lin mt-2">
                  {nao.map((p) => (
                    <button key={p[0]} type="button" className="b s" onClick={() => P(p[0], 6)}>
                      {nP(c, p[0])}
                    </button>
                  ))}
                </div>
              </div>
              <Epoca />
            </>
          )}
          {aba === 'folha' && (
            <>
              <PARTES.img />
              <Gal
                t="Só para monstros"
                l={MOL}
                v={c.vis.l}
                on={(l) => m({ vis: { ...c.vis, l } })}
              />
              <Gal
                t="Iguais às dos jogadores"
                l={[...OFL, ...PEL]}
                v={c.vis.l}
                on={(l) => m({ vis: { ...c.vis, l } })}
              />
              <Cenarios f={c} on={(o) => m({ vis: { ...c.vis, ...o } })} />
              <details className="ops">
                <summary>Mudar cores, letra e fundo</summary>
                <div className="grid gap-4 mt-2">
                  <PARTES.vis />
                </div>
              </details>
            </>
          )}
        </div>
        <aside>
          <FolhaV f={fo} t="Como vai ficar" on={toca} />
          <p className="di">Toque numa parte da folha para mexer nela.</p>
        </aside>
      </div>
      <footer className="cpf">
        <button type="button" className="b cel" onClick={() => open(<Previa toca={toca} />)}>
          <Ln n="olho" s={20} />
          Ver a folha
        </button>
        <span className="mrs">
          <Etq v={2}>{c.cat || 'Criatura'}</Etq>
          {(['f', 'm', 'e'] as const).map((k) => (
            <Dado key={k} d={c.at[k]} s={28} />
          ))}
          <b>
            PV {c.pvM}
            {c.pdM ? `, PD ${c.pdM}` : ''}
          </b>
        </span>
        <span className="flex-1" />
        <button type="button" className="b p" onClick={fim}>
          Criar criatura
        </button>
      </footer>
    </div>
  );
}
function Previa({ toca }: { toca: (a: string) => void }) {
  const { close } = useApp(),
    c = useRC()!.f;
  return (
    <Mod t="Como vai ficar" w={900}>
      <div className="grid gap-3">
        <FolhaV
          f={folhaDe(c, 'frente')}
          t="Como vai ficar"
          on={(a) => {
            close();
            setTimeout(() => toca(a), 80);
          }}
        />
        <p className="di">Toque numa parte da folha para mexer nela.</p>
      </div>
    </Mod>
  );
}
