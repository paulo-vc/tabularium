/* O painel de editar. A folha muda enquanto a pessoa escreve. */
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  APD,
  AT,
  DDC,
  DDS,
  NAT,
  SIG,
  OCUP,
  OCV,
  PER,
  PERF,
  RELN,
  RELR,
  type Ak,
  type Dd,
} from './base';
import {
  POS0,
  SO_MON,
  medi,
  atT,
  carga,
  corF,
  corU,
  habP,
  nAt,
  perDe,
  uid,
  usaP,
  type C,
  type F,
  type Img,
  type It,
  type Pos,
  type S,
  type Vis,
} from './tipos';
import { EscEl, EscEl2 } from './Elem';
import { Anom, EdAn } from './Anom';
import { Escala } from './Escala';
import { Cenarios } from './Cena';
import { Vence } from './Vence';
import { Talento, recP } from './Vocs';
import { ESim } from './Simb';
import { Marcas } from './Marcas';
import { completa, orca } from './auto';
import { Epoca, Tipos } from './Epoca';
import { ICR, forca } from './prontos';
import { BLOCOS, FTX, NF, folhaDe } from './folhas';
import { VUL } from './vulto';
import { download, pick, slug } from './arq';
import { pngDe, preparaFundo, preparaImg, tiraFundo } from './img';
import { guia, mudaNv, poePerf, vidaK } from './guia';
import { atrP, vidaP } from './pontos';
import { BRD, CAMPOS, PIPS, TEMAS, TEX, TOM, VEST, VESTM, limpa } from './temas';
import { MOL, NOL, OFL, PEL, mini } from './mini';
import { PRONTOS, conjs, deF, gravaCj, lerCj, vesteCj, type Cj } from './conj';
import { descDe } from './descr';
import { Corpo } from './Item';
import { EHab } from './Habs';
import { useCamps } from './camp';
import { ERit } from './Rit';
import { Dica, ENivel } from './Nivel';
import { Foto } from './Foto';
import { Loja, larga } from './PaginaDaLoja';
import { gravaVis, lerVz, visuais, type Vz } from './visuais';
import {
  Busca,
  Dado,
  Esc,
  EscD,
  Fd,
  IB,
  Ic,
  Ln,
  Ops,
  Ps,
  Ric,
  Seg,
  Tg,
  Tx,
  cvar,
  hit,
  useApp,
} from './ui';
export const mover = <T,>(l: T[], i: number, d: number): T[] => {
  const n = [...l],
    j = i + d;
  if (j < 0 || j >= n.length) return l;
  [n[i], n[j]] = [n[j], n[i]];
  return n;
};
const TB: [string, string][] = [
    ['prog', 'Guia e nível'],
    ['id', 'Quem é'],
    ['num', 'Atributos'],
    ['per', 'Perícias'],
    ['hab', 'Habilidades'],
    ['rit', 'Rituais'],
    ['vida', 'PV e PD'],
    ['itens', 'Itens'],
    ['costas', 'História'],
    ['img', 'Imagem'],
    ['vis', 'Aparência'],
  ],
  TC: [string, string][] = [
    ['id', 'Quem é'],
    ['num', 'Atributos'],
    ['per', 'Perícias'],
    ['ac', 'Ações'],
    ['hab', 'Habilidades'],
    ['rit', 'Rituais'],
    ['est', 'Estratégia'],
    ['vida', 'PV e PD'],
    ['itens', 'Itens'],
    ['costas', 'História'],
    ['img', 'Imagem'],
    ['vis', 'Aparência'],
  ];
/** Descobre a aba certa a partir do que foi tocado na folha. */
export const abaDe = (a: string) =>
  a.startsWith('hab:rit_')
    ? 'rit'
    : a.startsWith('hab:px_')
      ? 'per'
      : ((
          {
            nome: 'id',
            id: 'id',
            at: 'num',
            per: 'per',
            pericias: 'per',
            pv: 'vida',
            pd: 'vida',
            imp: 'vida',
            bar: 'hab',
            hab: 'hab',
            img: 'img',
            costas: 'costas',
            rel: 'costas',
            itens: 'itens',
            est: 'est',
            ac: 'ac',
            en: 'est',
            rit: 'rit',
            prog: 'prog',
          } as Record<string, string>
        )[a.split(':')[0]] ?? 'id');
/** Bloco com título, que abre e fecha. */
const Bl = ({
  t,
  x,
  children,
  ab = true,
  end,
}: {
  t: string;
  x?: string;
  children: ReactNode;
  ab?: boolean;
  end?: ReactNode;
}) => {
  const [o, setO] = useState(ab);
  return (
    <section className={`bl${o ? ' on' : ''}`}>
      <header>
        <button type="button" aria-expanded={o} onClick={() => setO(!o)}>
          <Ln n={o ? 'desce' : 'dir'} s={18} />
          <b>{t}</b>
        </button>
        {o && end}
      </header>
      {o && (
        <div>
          {x && <p className="di">{x}</p>}
          {children}
        </div>
      )}
    </section>
  );
};
export function Editor({
  aba,
  set,
  fim,
  gu,
  setGu,
}: {
  aba: string;
  set: (a: string) => void;
  fim: () => void;
  gu: boolean;
  setGu: (v: boolean) => void;
}) {
  const { f: f0, undo } = useApp(),
    f = f0!,
    c = f.t === 'c',
    l = c ? TC : TB,
    a = l.some((q) => q[0] === aba) ? aba : 'id',
    gs = guia(f.modo, f.nv),
    i = gs.findIndex((q) => q.a === a),
    g = gu && i >= 0 ? gs[i] : null,
    topo = useRef<HTMLDivElement>(null),
    rail = useRef<HTMLElement>(null);
  useEffect(() => {
    topo.current?.scrollTo(0, 0);
    const b = rail.current,
      q = b?.querySelector<HTMLElement>('.on');
    if (b && q)
      b.scrollTo({
        left: q.offsetLeft - b.clientWidth / 2 + q.clientWidth / 2,
        top: q.offsetTop - b.clientHeight / 2,
      });
    if (matchMedia('(max-width:820px)').matches) scrollTo(0, 0);
  }, [a]);
  const vai = (k: string) => set(k);
  return (
    <aside className="edt" aria-label="Editar">
      <nav ref={rail} aria-label="Partes da ficha">
        {l.map(([k, n]) => (
          <button
            key={k}
            type="button"
            className={a === k ? 'on' : ''}
            aria-current={a === k}
            onClick={() => vai(k)}
          >
            <Ln n={k} s={23} />
            <span>{n}</span>
          </button>
        ))}
      </nav>
      <div className="edm">
        <header>
          <h2>{l.find((q) => q[0] === a)![1]}</h2>
          <IB n="volta" t="Desfazer" on={undo} />
          {!c && (
            <button
              className={`b s${gu ? ' sel' : ''}`}
              aria-pressed={gu}
              onClick={() => setGu(!gu)}
            >
              Guia
            </button>
          )}
          <button className="b s p" onClick={fim}>
            Pronto
          </button>
        </header>
        <div className="edc" ref={topo} key={a}>
          {g && (
            <div className="gui">
              <div className="gup" role="img" aria-label={`Passo ${i + 1} de ${gs.length}`}>
                {gs.map((q, j) => (
                  <i key={q.a} className={j <= i ? 'on' : ''} />
                ))}
              </div>
              <p className="gun">
                Passo {i + 1} de {gs.length}: {g.t}
              </p>
              <div className="ric">
                <Ric t={g.x} />
              </div>
              <p className="gud">
                <Ln n="hab" s={17} />
                {g.d}
              </p>
            </div>
          )}
          {!g &&
            !c &&
            (() => {
              const q = gs.find((z) => z.a === a);
              return q ? <Dica x={q.x} d={q.d} /> : null;
            })()}
          {a === 'prog' ? (
            <ENivel
              vai={vai}
              comeca={() => {
                setGu(true);
                vai(gs[0].a);
              }}
            />
          ) : a === 'rit' ? (
            <ERit />
          ) : a === 'img' ? (
            <EImg />
          ) : a === 'vis' ? (
            <EVis />
          ) : a === 'hab' ? (
            <EHab />
          ) : a === 'num' ? (
            <ENum />
          ) : a === 'per' ? (
            <EPer />
          ) : a === 'vida' ? (
            <EVida />
          ) : a === 'itens' ? (
            <EItens />
          ) : a === 'costas' ? (
            <EHist />
          ) : c ? (
            <ECria a={a} />
          ) : (
            <EId />
          )}
        </div>
        {gu && i >= 0 && (
          <footer>
            <button className="b" disabled={!i} onClick={() => vai(gs[i - 1].a)}>
              Voltar
            </button>
            <button className="b p" onClick={() => (i < gs.length - 1 ? vai(gs[i + 1].a) : fim())}>
              {i < gs.length - 1 ? `Próximo: ${gs[i + 1].t}` : 'Terminar'}
            </button>
          </footer>
        )}
      </div>
    </aside>
  );
}
const useM = () => {
  const { f, up } = useApp();
  return [
    f!,
    (o: Partial<Omit<S, 't'> & Omit<C, 't'>>) =>
      up('campo ' + Object.keys(o)[0], (x) => ({ ...x, ...o }) as F),
  ] as const;
};
/* ---------- quem é ---------- */
function EId() {
  const { upS } = useApp(),
    cps = useCamps(),
    [f, m] = useM(),
    s = f as S,
    v = medi(s),
    k = s.modo === 'krampus',
    oc = v ? OCV : OCUP,
    perf = (n: string) => upS('perfil', (z) => poePerf(z, n));
  return (
    <>
      <Fd l="Nome">
        <Tx
          v={s.nome}
          on={(nome) => m({ nome })}
          maxLength={60}
          className="gde"
          placeholder={v ? 'Sorcha da Ponte' : 'Tarsila'}
        />
      </Fd>
      <div>
        <p className="lab">Perfil</p>
        <div className="prf">
          {PERF.map(([n, c, x]) => (
            <button
              key={n}
              type="button"
              className={s.perf === n ? 'on' : ''}
              aria-pressed={s.perf === n}
              style={cvar(c)}
              onClick={() => perf(n)}
            >
              <b>{n}</b>
              <small>
                {x}. Vem com {habP(n, s.modo, s.nv)!.n}.
              </small>
            </button>
          ))}
        </div>
      </div>
      <div className="g2">
        <Fd l="Perfil escrito">
          <Tx v={s.perf} on={(perf) => m({ perf })} />
        </Fd>
        <Ps
          l="Nível"
          v={s.nv}
          a={k ? 1 : 0}
          b={k ? 10 : 99}
          on={(nv) => (k ? upS('campo nv', (z) => mudaNv(z, nv)) : m({ nv }))}
        />
      </div>
      <Bl
        t={`Vocação: ${s.voc || 'nenhuma'}`}
        ab={false}
        x="Dá uma ativa e uma passiva, e recomenda perícias."
      >
        <Talento />
      </Bl>
      <Fd l="Trabalho">
        <Tx v={s.ocup} on={(ocup) => m({ ocup })} />
      </Fd>
      {!k && <Ops o={oc} v={s.ocup} on={(ocup) => m({ ocup })} />}
      <div className="g2">
        <Fd l="Nome da vocação">
          <Tx v={s.voc} on={(voc) => m({ voc })} placeholder="Focado" />
        </Fd>
        <Fd l="Idade">
          <Tx v={s.idade} on={(idade) => m({ idade })} />
        </Fd>
      </div>
      <Fd l="Quem joga">
        <Tx v={s.jog} on={(jog) => m({ jog })} />
      </Fd>
      {cps.length > 0 && (
        <Esc
          l="Campanha"
          o={[['', 'Nenhuma'], ...cps.map((q) => [q.n, q.n] as [string, string])]}
          v={s.camp}
          on={(camp: string) => m({ camp })}
        />
      )}
    </>
  );
}
/* ---------- atributos ---------- */
function ENum() {
  const { up } = useApp(),
    [f, m] = useM(),
    c = f.t === 'c',
    ap = atrP(f);
  return (
    <>
      {c && (
        <Bl t="Mexer em tudo de uma vez" x="Sobe ou desce atributos, perícias, PV e PD juntos.">
          <div className="lin">
            <button
              className="b s"
              onClick={() => {
                up('força', (q) => forca(q as C, -1));
              }}
            >
              Mais fraca
            </button>
            <button
              className="b s"
              onClick={() => {
                up('força', (q) => forca(q as C, 1));
              }}
            >
              Mais forte
            </button>
          </div>
        </Bl>
      )}
      {ap && (
        <div className={`orc${ap.f > 0 ? '' : ap.f < 0 ? ' ru' : ' ok'}`}>
          <div>
            <b>
              {ap.f > 0
                ? `${ap.f === 1 ? 'Falta' : 'Faltam'} ${ap.f} ${ap.f === 1 ? 'passo' : 'passos'}`
                : ap.f < 0
                  ? `${-ap.f} a mais`
                  : 'Certinho'}
            </b>
            <small>
              {ap.u} de {ap.t} passos de atributo. Todos começam em d6, e um passo leva ao d8.
            </small>
          </div>
          <i aria-hidden="true">
            <u style={{ width: `${Math.min(100, (ap.u / ap.t) * 100)}%` }} />
          </i>
        </div>
      )}
      <div className="atc">
        {AT.map(([k, n, x]) => (
          <div key={k}>
            <div>
              <Dado d={f.at[k]} s={64} />
              <p>
                <b>{nAt(f, k)}</b>
                <small>{x}</small>
              </p>
              <span>
                <button
                  type="button"
                  aria-label={`Baixar ${n}`}
                  disabled={f.at[k] === 4}
                  onClick={() => m({ at: { ...f.at, [k]: DDC[DDC.indexOf(f.at[k]) - 1] } })}
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label={`Subir ${n}`}
                  disabled={f.at[k] === (c ? 20 : 12)}
                  onClick={() => m({ at: { ...f.at, [k]: DDC[DDC.indexOf(f.at[k]) + 1] } })}
                >
                  +
                </button>
              </span>
            </div>
            <EscD l={n} v={f.at[k]} o={c ? DDC : DDS} on={(d) => m({ at: { ...f.at, [k]: d } })} />
            {f.tmp[k] !== 0 && (
              <p className="di">
                Está {f.tmp[k] > 0 ? `+${f.tmp[k]}` : f.tmp[k]} até o fim da cena.{' '}
                <button className="lk" onClick={() => m({ tmp: { ...f.tmp, [k]: 0 } })}>
                  Voltar ao normal
                </button>
              </p>
            )}
          </div>
        ))}
      </div>
      <Bl t="Trocar os nomes" ab={f.modo === 'livre'} x="Deixe vazio para usar o nome normal.">
        <div className="g2">
          {(
            [
              ['f', 'Físico'],
              ['m', 'Mente'],
              ['e', 'Emoção'],
              ['pv', 'PV'],
              ['pd', 'PD'],
            ] as const
          ).map(([k, n]) => (
            <Fd key={k} l={n}>
              <Tx
                v={f.rot[k]}
                placeholder={n}
                maxLength={k.length > 1 ? 4 : 14}
                on={(z) => m({ rot: { ...f.rot, [k]: z } })}
              />
            </Fd>
          ))}
        </div>
      </Bl>
    </>
  );
}
/* ---------- perícias ---------- */
function EPer({ rec = [] }: { rec?: string[] }) {
  const { up } = useApp(),
    [f, m] = useM(),
    RC = new Set([...rec, ...(f.t === 'a' ? recP(f) : [])]),
    c = f.t === 'c',
    L = perDe(f),
    fora = PER.filter((p) => !usaP(f, p[0])),
    [ver, setVer] = useState<string | null>(null);
  const muda = (k: string, d: Dd) =>
      k.startsWith('x_')
        ? m({ px: f.px.map((q) => ('x_' + q.id === k ? { ...q, d } : q)) })
        : m({ per: { ...f.per, [k]: d } }),
    tira = (k: string) =>
      k.startsWith('x_')
        ? m({ px: f.px.filter((q) => 'x_' + q.id !== k) })
        : up('esconder', (x) => ({ ...x, oc: [...x.oc, k], per: { ...x.per, [k]: 4 as Dd } })),
    poe = (k: string) =>
      up('mostrar', (x) => ({
        ...x,
        oc: x.oc.filter((q) => q !== k),
        ...(usaP({ ...x, oc: [] }, k) ? {} : { per: { ...x.per, [k]: 6 as Dd } }),
      }));
  const T: readonly Dd[] = c ? DDC : DDS,
    o = orca(f),
    teto = c ? 20 : (o?.teto ?? 12),
    [bq, setBq] = useState(''),
    [so, setSo] = useState(''),
    falta = o ? o.a - o.u : 0,
    passa = o ? o.u - o.b : 0,
    Lv = L.filter(
      (q) =>
        (so === 't' ? q.d > 4 : so === '4' ? q.d === 4 : so === 'r' ? RC.has(q.k) : true) &&
        hit(bq, q.n, SIG[q.k] ?? '', PER.find((p) => p[0] === q.k)?.[1] ?? ''),
    ),
    foraB = bq.trim() ? fora.filter((p) => hit(bq, p[1], SIG[p[0]] ?? '')) : [];
  return (
    <>
      <details className="ops" open={c || undefined}>
        <summary>Trocar a época</summary>
        <div className="mt-2">
          <Epoca />
        </div>
      </details>
      {!c && f.modo === 'livre' && f.per && <p className="di">Aqui não tem limite de passos.</p>}
      {o && (
        <div className={`orc${falta > 0 ? '' : passa > 0 ? ' ru' : ' ok'}`}>
          <div>
            <b>
              {falta > 0
                ? `${falta === 1 ? 'Falta' : 'Faltam'} ${falta}`
                : passa > 0
                  ? `${passa} a mais`
                  : 'Certinho'}
            </b>
            <small>
              {o.u} de {o.a === o.b ? o.a : `${o.a} a ${o.b}`} passos. {o.x}. Limite d{o.teto}.
            </small>
          </div>
          <i aria-hidden="true">
            <u style={{ width: `${Math.min(100, (o.u / Math.max(1, o.b)) * 100)}%` }} />
          </i>
          <div className="lin">
            {falta > 0 && (
              <button
                type="button"
                className="b s p"
                onClick={() => up('distribuir', (x) => completa(x as S))}
              >
                Gastar por mim
              </button>
            )}
            <button
              type="button"
              className="b s"
              onClick={() =>
                up(
                  'zerar perícias',
                  (x) =>
                    ({
                      ...x,
                      apt: '',
                      px: x.px
                        .filter((z) => !/^Aptidão/.test(z.n))
                        .map((z) => ({ ...z, d: 4 as Dd })),
                      per: Object.fromEntries(Object.keys(x.per).map((k) => [k, 4 as Dd])),
                    }) as F,
                )
              }
            >
              Começar do zero
            </button>
          </div>
        </div>
      )}
      <div className="pbq">
        <Busca v={bq} on={setBq} p="Achar perícia: mentir, porta, sangue" />
        <Seg
          o={
            [
              ['', 'Todas'],
              ['t', 'Treinadas'],
              ['4', 'Em d4'],
              ...(RC.size ? [['r', 'Recomendadas'] as const] : []),
            ] as [string, string][]
          }
          v={so}
          on={setSo}
        />
      </div>
      <p className="di">
        Use − e + para mudar o dado. Toque no nome para ver o que ela faz.
        {RC.size > 0 && ' A estrela marca as recomendadas.'}
      </p>
      {!Lv.length && !foraB.length && (
        <p className="vaz">Nenhuma perícia assim. Dá para criar uma aqui embaixo.</p>
      )}
      {foraB.length > 0 && (
        <div className="cta">
          <p>Está escondida nesta época:</p>
          <div className="lin mt-2">
            {foraB.map((p) => (
              <button
                key={p[0]}
                className="ch ico"
                onClick={() => {
                  poe(p[0]);
                  setBq('');
                }}
              >
                <Ic k={p[0]} s={18} />
                Pôr {p[1]}
              </button>
            ))}
          </div>
        </div>
      )}
      {AT.map(([a]) => {
        const l = Lv.filter((q) => q.a === a);
        return l.length ? (
          <section key={a} className="gpe">
            <header>
              <Dado d={atT(f, a)} s={28} />
              <b>{nAt(f, a)}</b>
            </header>
            {l.map((q) => (
              <Fragment key={q.k}>
                <div className={q.d > 4 ? 'tr' : ''}>
                  <button
                    type="button"
                    className="pnm"
                    aria-expanded={ver === q.k}
                    onClick={() => setVer(ver === q.k ? null : q.k)}
                  >
                    <Ic
                      k={
                        q.k.startsWith('x_')
                          ? /^Apt/.test(q.n)
                            ? 'apt'
                            : /^Of/.test(q.n)
                              ? 'ofic'
                              : ''
                          : q.k
                      }
                    />
                    {q.n}
                    {RC.has(q.k) && (
                      <span className="rcm" title="Recomendada">
                        <Ln n="fav" s={15} on />
                        <span className="hide">, recomendada</span>
                      </span>
                    )}
                  </button>
                  <span className="stp" role="group" aria-label={q.n}>
                    <button
                      type="button"
                      aria-label={`Baixar ${q.n}`}
                      disabled={q.d === T[0]}
                      onClick={() => muda(q.k, T[T.indexOf(q.d) - 1] ?? 4)}
                    >
                      −
                    </button>
                    <Dado d={q.d} s={38} />
                    <button
                      type="button"
                      aria-label={`Subir ${q.n}`}
                      disabled={q.d >= teto || q.d === T[T.length - 1]}
                      title={q.d >= teto ? 'No limite do nível' : undefined}
                      onClick={() => muda(q.k, T[T.indexOf(q.d) + 1])}
                    >
                      +
                    </button>
                  </span>
                </div>
                {ver === q.k && (
                  <div className="cx pex">
                    <div className="lin ali">
                      <EscD l={`Dado de ${q.n}`} v={q.d} o={T} on={(d) => muda(q.k, d)} />
                      <button
                        type="button"
                        className="lk"
                        onClick={() => {
                          tira(q.k);
                          setVer(null);
                        }}
                      >
                        Tirar da ficha
                      </button>
                    </div>
                    <p>
                      {SIG[q.k] ??
                        f.px.find((z) => 'x_' + z.id === q.k)?.x ??
                        'Perícia criada por você.'}
                    </p>
                    {q.k.startsWith('x_') ? (
                      <>
                        <Fd l="Nome">
                          <Tx
                            v={f.px.find((z) => 'x_' + z.id === q.k)?.n ?? ''}
                            on={(n) =>
                              m({ px: f.px.map((z) => ('x_' + z.id === q.k ? { ...z, n } : z)) })
                            }
                          />
                        </Fd>
                        <Fd l="O que ela faz">
                          <Tx
                            v={f.px.find((z) => 'x_' + z.id === q.k)?.x ?? ''}
                            on={(x) =>
                              m({ px: f.px.map((z) => ('x_' + z.id === q.k ? { ...z, x } : z)) })
                            }
                          />
                        </Fd>
                      </>
                    ) : (
                      <Fd l="Chamar de outro jeito">
                        <Tx
                          v={f.ren[q.k] ?? ''}
                          placeholder={q.n}
                          maxLength={40}
                          on={(n) => m({ ren: { ...f.ren, [q.k]: n } })}
                        />
                      </Fd>
                    )}
                    <Esc
                      l="Atributo"
                      o={AT.map((z) => [z[0], nAt(f, z[0])] as const)}
                      v={q.a}
                      on={(k: Ak) =>
                        q.k.startsWith('x_')
                          ? m({ px: f.px.map((z) => ('x_' + z.id === q.k ? { ...z, a: k } : z)) })
                          : m({ atp: { ...f.atp, [q.k]: k } })
                      }
                    />
                  </div>
                )}
              </Fragment>
            ))}
          </section>
        ) : null;
      })}
      <EApt />
      <Bl t="Criar perícia" x="Aparece na folha, no cartão e na hora de rolar.">
        {f.px.map((q) => (
          <div key={q.id} className="cx">
            <div className="lin nw">
              <Tx
                aria-label="Nome da perícia"
                placeholder="Nome"
                v={q.n}
                on={(n) => m({ px: f.px.map((z) => (z.id === q.id ? { ...z, n } : z)) })}
              />
              <IB n="x" s={16} t="Tirar perícia" on={() => tira('x_' + q.id)} />
            </div>
            <Esc
              o={AT.map((z) => [z[0], nAt(f, z[0])] as const)}
              v={q.a}
              on={(a: Ak) => m({ px: f.px.map((z) => (z.id === q.id ? { ...z, a } : z)) })}
            />
            <Tx
              aria-label="O que ela faz"
              placeholder="O que ela faz"
              v={q.x ?? ''}
              on={(x) => m({ px: f.px.map((z) => (z.id === q.id ? { ...z, x } : z)) })}
            />
          </div>
        ))}
        <button
          className="b s p jsf"
          onClick={() => m({ px: [...f.px, { id: uid(), n: '', a: 'm', d: 6, x: '' }] })}
        >
          Criar perícia
        </button>
      </Bl>
      {fora.length > 0 && (
        <Bl t="Perícias escondidas" ab={false} x="Toque para pôr na ficha.">
          <div className="lin">
            {fora.map((p) => (
              <button key={p[0]} className="ch ico" onClick={() => poe(p[0])}>
                <Ic k={p[0]} s={18} />
                {p[1]}
              </button>
            ))}
          </div>
        </Bl>
      )}
    </>
  );
}
/** Todos os campos de Aptidão, cada um com o seu dado. O maior fica na perícia principal, e os outros viram linhas próprias. */
const nomeA = (n: string) => n.match(/^Aptidão\s*\((.+)\)$/)?.[1] ?? '';
export const poeApt = (f: F, c: string, d: Dd): F => {
  const l = f.px.filter((q) => nomeA(q.n)),
    ig = (a: string) => a.toLowerCase() === c.toLowerCase(),
    q = l.find((z) => ig(nomeA(z.n)));
  if (ig(f.apt)) {
    if (d > 4 || !l.length)
      return { ...f, per: { ...f.per, apt: d }, ...(d === 4 ? { apt: '' } : {}) } as F;
    const p = [...l].sort((a, b) => b.d - a.d)[0];
    return {
      ...f,
      apt: nomeA(p.n),
      per: { ...f.per, apt: p.d },
      px: f.px.filter((z) => z.id !== p.id),
    } as F;
  }
  if (q)
    return {
      ...f,
      px:
        d > 4
          ? f.px.map((z) => (z.id === q.id ? { ...z, d } : z))
          : f.px.filter((z) => z.id !== q.id),
    } as F;
  if (d === 4) return f;
  if (!f.apt)
    return { ...f, apt: c, oc: f.oc.filter((z) => z !== 'apt'), per: { ...f.per, apt: d } } as F;
  return { ...f, px: [...f.px, { id: uid(), n: `Aptidão (${c})`, a: 'm', d }] } as F;
};
export const dadoA = (f: F, c: string): Dd =>
  f.apt.toLowerCase() === c.toLowerCase()
    ? f.per.apt
    : (f.px.find((q) => nomeA(q.n).toLowerCase() === c.toLowerCase())?.d ?? 4);
function EApt() {
  const { f: f0, up } = useApp(),
    f = f0!,
    [g, setG] = useState(f.modo === 'higan' || f.cj === 'Higan' ? 'j' : medi(f) ? 'v' : 'h'),
    [nv, setNv] = useState(''),
    G = APD.find((q) => q[0] === g)!,
    ja = new Set(G[2].map((q) => q[0].toLowerCase())),
    fora = [f.apt, ...f.px.map((q) => nomeA(q.n))].filter((q) => q && !ja.has(q.toLowerCase())),
    P = (c: string, d: Dd) => up('aptidão', (x) => poeApt(x, c, d)),
    T: readonly Dd[] = f.t === 'c' ? DDC : DDS,
    teto = f.t === 'c' ? 20 : (orca(f)?.teto ?? 12);
  return (
    <Bl
      t="Aptidões"
      x="Cada campo é uma perícia separada. Os que ficam em d4 não aparecem na folha."
    >
      <Seg o={APD.map((q) => [q[0], q[1]] as const)} v={g} on={setG} />
      <div className="gpe">
        {[
          ...G[2],
          ...fora.map((q) => [q, 'De outra época, ou criada por você'] as [string, string]),
        ].map(([n, x]) => {
          const d = dadoA(f, n);
          return (
            <div key={n} className={d > 4 ? 'tr' : ''}>
              <p className="pnm">
                <Ic k="apt" />
                <span>
                  {n}
                  <small>{x}</small>
                </span>
              </p>
              <span className="stp" role="group" aria-label={`Aptidão: ${n}`}>
                <button
                  type="button"
                  aria-label={`Baixar ${n}`}
                  disabled={d === T[0]}
                  onClick={() => P(n, T[T.indexOf(d) - 1] ?? 4)}
                >
                  −
                </button>
                <Dado d={d} s={38} />
                <button
                  type="button"
                  aria-label={`Subir ${n}`}
                  disabled={d >= teto || d === T[T.length - 1]}
                  onClick={() => P(n, T[T.indexOf(d) + 1])}
                >
                  +
                </button>
              </span>
            </div>
          );
        })}
      </div>
      <div className="lin nw">
        <Tx
          aria-label="Outro campo"
          placeholder="Outro campo: Culinária"
          v={nv}
          on={setNv}
          maxLength={30}
        />
        <button
          className="b s"
          disabled={!nv.trim()}
          onClick={() => {
            P(nv.trim(), 6);
            setNv('');
          }}
        >
          Pôr
        </button>
      </div>
    </Bl>
  );
}
/** Conjuntos que a pessoa montou: escolher as perícias, pôr novas, guardar e usar de novo. */
export function EConj() {
  const { f: f0, up, toast } = useApp(),
    f = f0!,
    [l, setL] = useState(conjs),
    [ed, setEd] = useState<Cj | null>(null),
    g = (x: Cj[]) => {
      if (gravaCj(x)) setL(x);
      else toast('Não coube na memória do navegador');
    },
    usa = (q: Cj) => {
      up('conjunto', (x) => vesteCj(x, q));
      toast(`${q.n} na ficha`);
    },
    M = (o: Partial<Cj>) => setEd((q) => q && { ...q, ...o });
  if (ed) {
    const tem = l.some((q) => q.id === ed.id),
      pronto = { ...ed, n: ed.n.trim() || 'Meu pacote', px: ed.px.filter((q) => q.n.trim()) },
      salva = (u: boolean) => {
        g(tem ? l.map((q) => (q.id === ed.id ? pronto : q)) : [pronto, ...l]);
        setEd(null);
        if (u) usa(pronto);
        else toast('Pacote guardado');
      };
    return (
      <section className="cx cjx">
        <h3>{tem ? 'Mudar pacote' : 'Novo pacote de época'}</h3>
        <Fd l="Nome">
          <Tx
            v={ed.n}
            on={(n) => M({ n })}
            placeholder="Arkham 1920, Faroeste, Espaço"
            maxLength={40}
          />
        </Fd>
        <div>
          <p className="lab">Quais perícias entram: {ed.per.length + pronto.px.length}</p>
          <div className="lin mb-2">
            <button type="button" className="b s" onClick={() => M({ per: PER.map((p) => p[0]) })}>
              Todas
            </button>
            <button type="button" className="b s" onClick={() => M({ per: [] })}>
              Nenhuma
            </button>
          </div>
          <div className="cjl">
            {PER.map((p) => {
              const on = ed.per.includes(p[0]);
              return (
                <div key={p[0]} className={on ? 'on' : ''}>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={p[1]}
                    onClick={() =>
                      M({ per: on ? ed.per.filter((q) => q !== p[0]) : [...ed.per, p[0]] })
                    }
                  >
                    <Ic k={p[0]} s={20} />
                    {!on && p[1]}
                  </button>
                  {on && (
                    <>
                      <Tx
                        aria-label={`Nome de ${p[1]}`}
                        placeholder={p[1]}
                        v={ed.ren[p[0]] ?? ''}
                        maxLength={40}
                        on={(n) => {
                          const r = { ...ed.ren };
                          if (n) r[p[0]] = n;
                          else delete r[p[0]];
                          M({ ren: r });
                        }}
                      />
                      <select
                        aria-label={`Atributo de ${p[1]}`}
                        value={ed.atp[p[0]] ?? p[3]}
                        onChange={(e) => M({ atp: { ...ed.atp, [p[0]]: e.target.value as Ak } })}
                      >
                        {AT.map((z) => (
                          <option key={z[0]} value={z[0]}>
                            {nAt(f, z[0])}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <p className="di mt-2">Para mudar o nome de uma, escreva em cima dela.</p>
        </div>
        <div className="grid gap-2">
          <p className="lab">Perícias novas</p>
          {ed.px.map((q, i) => {
            const P = (o: Partial<Cj['px'][0]>) =>
              M({ px: ed.px.map((z, j) => (j === i ? { ...z, ...o } : z)) });
            return (
              <div key={i} className="cx">
                <div className="lin nw">
                  <Tx
                    aria-label="Nome da perícia nova"
                    placeholder="Cavalgar"
                    v={q.n}
                    on={(n) => P({ n })}
                    maxLength={40}
                  />
                  <IB
                    n="x"
                    s={16}
                    t="Tirar perícia nova"
                    on={() => M({ px: ed.px.filter((_, j) => j !== i) })}
                  />
                </div>
                <Esc
                  o={AT.map((z) => [z[0], nAt(f, z[0])] as const)}
                  v={q.a}
                  on={(a: Ak) => P({ a })}
                />
                <Tx
                  aria-label="O que a perícia nova faz"
                  placeholder="O que ela faz"
                  v={q.x}
                  on={(x) => P({ x })}
                />
              </div>
            );
          })}
          <button
            type="button"
            className="b s jsf"
            onClick={() => M({ px: [...ed.px, { n: '', a: 'm', x: '' }] })}
          >
            Pôr perícia nova
          </button>
        </div>
        <div className="lin">
          <button className="b p" onClick={() => salva(true)}>
            Guardar e usar
          </button>
          <button className="b" onClick={() => salva(false)}>
            Só guardar
          </button>
          <button className="lk" onClick={() => setEd(null)}>
            Cancelar
          </button>
        </div>
      </section>
    );
  }
  return (
    <Bl
      t="Criar um pacote de época"
      ab={l.length > 0}
      x="Faça o seu: escolha quais perícias existem, mude os nomes e crie outras. Serve para personagem e criatura."
    >
      {l.map((q) => (
        <div key={q.id} className="vsl">
          <b>
            {q.n}
            <small className="di">
              {q.per.length + q.px.length} perícias{f.cj === q.n ? ', em uso' : ''}
            </small>
          </b>
          <button className="b s" onClick={() => usa(q)}>
            Usar
          </button>
          <button className="lk" onClick={() => setEd(q)}>
            Mudar
          </button>
          <button
            className="lk"
            onClick={async () =>
              toast(
                (await download(
                  `pericias-${slug(q.n)}.json`,
                  JSON.stringify({ app: 'segunda-ordem', v: 1, conjunto: q }, null, 1),
                ))
                  ? 'Pacote salvo'
                  : 'O arquivo não foi salvo',
              )
            }
          >
            Baixar
          </button>
          <IB n="x" s={16} t={`Apagar ${q.n}`} on={() => g(l.filter((z) => z.id !== q.id))} />
        </div>
      ))}
      <div className="lin">
        <button className="b s p" onClick={() => setEd(deF(f))}>
          Criar pacote
        </button>
        {PRONTOS.map((q) => (
          <button
            key={q.n}
            type="button"
            className="b s"
            onClick={() =>
              setEd({
                id: uid(),
                n: `${q.n} do meu jeito`,
                per: q.per,
                ren: { ...q.ren },
                atp: {},
                px: q.px.map((z) => ({ ...z })),
              })
            }
          >
            A partir de {q.n}
          </button>
        ))}
        <button
          className="b s"
          onClick={async () => {
            const a = await pick('.json,application/json');
            if (!a) return;
            try {
              const q = lerCj(JSON.parse(await a.text()));
              if (!q) throw 0;
              g([q, ...l]);
              toast(`${q.n} carregado`);
            } catch {
              toast('Esse arquivo não é um pacote desta ficha.');
            }
          }}
        >
          Carregar
        </button>
      </div>
    </Bl>
  );
}
/* ---------- pv e pd ---------- */
/** Os pontos do nível, para dividir entre PV e PD. */
function Pontos() {
  const { up } = useApp(),
    [f] = useM(),
    p = vidaP(f)!,
    n = (i: number) => f.rot[i ? 'pd' : 'pv'] || (i ? 'PD' : 'PV'),
    lv = (f as S).nat === 'l',
    poe = (a: number, b: number, nat?: S['nat']) =>
      up('pontos', (x) => {
        const P = Math.max(1, p.b[0] + a),
          D = Math.max(0, p.b[1] + b);
        return {
          ...x,
          ...(nat ? { nat } : {}),
          pvM: P,
          pdM: D,
          pv: x.pv === x.pvM ? P : Math.min(x.pv, P),
          pd: x.pd === x.pdM ? D : Math.min(x.pd, D),
        } as F;
      }),
    atr = ['Físico', 'Emoção'];
  return (
    <div className="ptv">
      <div className={`orc${p.f > 0 ? '' : p.f < 0 ? ' ru' : ' ok'}`}>
        <div>
          <b>
            {p.f > 0
              ? `${p.f === 1 ? 'Falta' : 'Faltam'} ${p.f} ${p.f === 1 ? 'ponto' : 'pontos'}`
              : p.f < 0
                ? `${-p.f} a mais`
                : 'Certinho'}
          </b>
          <small>
            {p.u} de {p.t} pontos. Cada nível dá 6, e você está no {f.nv}.
            {p.f < 0
              ? lv
                ? ' Na escolha livre, pode.'
                : ' Tudo bem, se vier de uma habilidade.'
              : ''}
          </small>
        </div>
        <i aria-hidden="true">
          <u style={{ width: `${Math.max(0, Math.min(100, (p.u / p.t) * 100))}%` }} />
        </i>
      </div>
      <div className="gpe">
        {[0, 1].map((i) => (
          <div key={i} className={p.g[i] > 0 ? 'tr' : ''}>
            <p className="pnm">
              <span>
                {n(i)} {p.b[i] + p.g[i]}
                <small>
                  {p.b[i]} de {nAt(f, i ? 'e' : 'f') || atr[i]}
                  {p.b[i] > f.at[i ? 'e' : 'f'] ? ' e da vocação' : ''}, mais {p.g[i]}{' '}
                  {p.g[i] === 1 ? 'seu' : 'seus'}
                </small>
              </span>
            </p>
            <span className="stp" role="group" aria-label={`Pontos em ${n(i)}`}>
              <button
                type="button"
                aria-label={`Tirar um ponto de ${n(i)}`}
                disabled={p.g[i] <= 0}
                onClick={() => poe(p.g[0] - (i ? 0 : 1), p.g[1] - (i ? 1 : 0))}
              >
                −
              </button>
              <b className="ptn">{p.g[i]}</b>
              <button
                type="button"
                aria-label={`Pôr um ponto em ${n(i)}`}
                disabled={!lv && p.f <= 0}
                onClick={() => poe(p.g[0] + (i ? 0 : 1), p.g[1] + (i ? 1 : 0))}
              >
                +
              </button>
            </span>
          </div>
        ))}
      </div>
      <div className="grid gap-2">
        <b>Natureza</b>
        <p className="di">Três divisões do livro, e a livre, em que você divide como quiser.</p>
        <div className="opl">
          {(
            [
              ['f', 'Física', 4, 2],
              ['q', 'Equilibrada', 3, 3],
              ['e', 'Emocional', 2, 4],
            ] as const
          ).map(([k, q, a, b]) => {
            const on = !lv && p.g[0] === a * f.nv && p.g[1] === b * f.nv;
            return (
              <button
                key={k}
                type="button"
                className={on ? 'on' : ''}
                aria-pressed={on}
                onClick={() => poe(a * f.nv, b * f.nv, k)}
              >
                <b>{q}</b>
                <small>
                  {a} em PV e {b} em PD por nível
                </small>
              </button>
            );
          })}
          <button
            type="button"
            className={lv ? 'on' : ''}
            aria-pressed={lv}
            onClick={() => poe(p.g[0], p.g[1], 'l')}
          >
            <b>Escolha livre</b>
            <small>Você divide nos botões de + e −, e pode passar da conta</small>
          </button>
        </div>
      </div>
    </div>
  );
}
function EVida() {
  const [f, m] = useM(),
    c = f.t === 'c',
    pt = vidaP(f),
    n = (k: 'pv' | 'pd') => f.rot[k] || k.toUpperCase(),
    Bx = ({ k, M }: { k: 'pv' | 'pd'; M: 'pvM' | 'pdM' }) => (
      <div className="vdb">
        <b>{n(k)}</b>
        <Ps
          l="Máximo"
          v={f[M]}
          a={k === 'pv' ? 1 : 0}
          b={c ? 999 : 300}
          on={(x) => m({ [M]: x, [k]: f[k] === f[M] ? x : Math.min(f[k], x) })}
        />
        <Ps l="Agora" v={f[k]} b={f[M]} on={(x) => m({ [k]: x })} />
      </div>
    );
  return (
    <>
      {pt && <Pontos />}
      {Bx({ k: 'pv', M: 'pvM' })}
      {Bx({ k: 'pd', M: 'pdM' })}
      {!c && f.modo === 'livre' && (
        <Bl
          t="Natureza"
          ab={(f as S).nat === 'l'}
          x="Do Krampus. Serve para calcular PV e PD, se quiser."
        >
          <ENat />
        </Bl>
      )}
      {c && (
        <>
          <Ps l="Redução de dano" v={(f as C).rd} b={50} on={(rd) => m({ rd })} />
          {(f as C).rd > 0 && (
            <Fd l="Quando a redução vale">
              <Tx
                v={(f as C).rdx}
                on={(rdx) => m({ rdx })}
                placeholder="Menos contra Sangue e fogo"
              />
            </Fd>
          )}
          <EFases />
        </>
      )}
      <Bl t="Ímpeto" ab={f.hab.some((h) => /^ímpeto$/i.test(h.n))}>
        <div className="g2">
          <Ps
            l="Espaços"
            v={f.impM}
            b={10}
            on={(impM) => m({ impM, imp: Math.min(f.imp, impM) })}
          />
          <Ps l="Cheios agora" v={f.imp} b={f.impM} on={(imp) => m({ imp })} />
        </div>
      </Bl>
      <Tg
        l="Dado de Pavor ligado"
        x="Aparece na folha e já vem marcado nos testes"
        v={f.pav}
        on={(pav) => m({ pav })}
      />
      <Marcas />
    </>
  );
}
/** Natureza: as três do livro, e a livre. */
export function ENat() {
  const { upS } = useApp(),
    [f0] = useM(),
    f = f0 as S,
    poe = (o: Partial<S>) => upS('natureza', (z) => ({ ...z, ...o })),
    [a, b] = f.nlv,
    t = a + b,
    [pv, pd] = vidaK(f);
  return (
    <>
      <div className="opl">
        {NAT.map(([k, q, x]) => (
          <button
            key={k}
            type="button"
            className={f.nat === k ? 'on' : ''}
            aria-pressed={f.nat === k}
            onClick={() => poe({ nat: k })}
          >
            <b>{q}</b>
            <small>{x}</small>
          </button>
        ))}
      </div>
      {f.nat === 'l' && (
        <div className="cx">
          <div className="g2">
            <Ps l="PV por nível" v={a} b={20} on={(v) => poe({ nlv: [v, b] })} />
            <Ps l="PD por nível" v={b} b={20} on={(v) => poe({ nlv: [a, v] })} />
          </div>
          <p className={`cta${t === 6 ? ' ok' : ''}`}>
            {t === 6
              ? 'Soma 6, igual às do livro.'
              : `Soma ${t}. As do livro somam 6, então esta deixa a pessoa mais ${t > 6 ? 'forte' : 'frágil'}.`}
          </p>
        </div>
      )}
      <button
        type="button"
        className="b s jsf"
        onClick={() => upS('natureza', (z) => ({ ...z, pv, pvM: pv, pd, pdM: pd }))}
      >
        Usar no nível {f.nv}: PV {pv}, PD {pd}
      </button>
    </>
  );
}
/** Fases do chefe: cada uma com o PV dela e um dado a mais nos testes. */
function EFases() {
  const [f, m] = useM(),
    c = f as C,
    poe = (fas: C['fas']) => {
      const fn = Math.max(0, Math.min(c.fn, fas.length - 1)),
        a = fas[fn];
      m({ fas, fn, ...(a ? { pvM: a.pv, pv: c.pv === c.pvM ? a.pv : Math.min(c.pv, a.pv) } : {}) });
    };
  return (
    <Bl
      t="Fases do chefe"
      ab={c.fas.length > 0}
      x="Quando o PV de uma fase acaba, começa a próxima, com o PV cheio. O dado extra entra sozinho nas rolagens."
    >
      {c.fas.map((q, i) => (
        <div key={i} className={`cx${i === c.fn ? ' sel' : ''}`}>
          <div className="lin nw">
            <b className="flex-1">
              Fase {i + 1}
              {i === c.fn ? ', agora' : ''}
            </b>
            {i !== c.fn && (
              <button className="b s" onClick={() => m({ fn: i, pv: q.pv, pvM: q.pv })}>
                Ir para ela
              </button>
            )}
            <IB
              n="x"
              s={16}
              t={`Tirar fase ${i + 1}`}
              on={() => poe(c.fas.filter((_, j) => j !== i))}
            />
          </div>
          <Ps
            l="PV"
            v={q.pv}
            a={1}
            b={999}
            on={(pv) => poe(c.fas.map((z, j) => (j === i ? { ...z, pv } : z)))}
          />
          <Esc
            l="Dado a mais nos testes"
            o={
              [
                [0, 'Nenhum'],
                [4, 'd4'],
                [6, 'd6'],
                [8, 'd8'],
                [10, 'd10'],
                [12, 'd12'],
              ] as const
            }
            v={q.d as 0}
            on={(d) => poe(c.fas.map((z, j) => (j === i ? { ...z, d: d as Dd | 0 } : z)))}
          />
        </div>
      ))}
      <button
        className="b s p jsf"
        onClick={() =>
          poe(
            c.fas.length
              ? [
                  ...c.fas,
                  {
                    pv: Math.max(1, c.fas[c.fas.length - 1].pv - 10),
                    d: ([4, 6, 8, 10, 12, 12] as Dd[])[c.fas.length] ?? 12,
                  },
                ]
              : [
                  { pv: c.pvM, d: 4 },
                  { pv: Math.max(1, c.pvM - 10), d: 6 },
                ],
          )
        }
      >
        {c.fas.length ? 'Mais uma fase' : 'Dividir em fases'}
      </button>
    </Bl>
  );
}
/** Lista de nome e texto: táticas, fraquezas. */
function ENt({
  t,
  x,
  l,
  on,
  p,
  b,
}: {
  t: string;
  x: string;
  l: C['tat'];
  on: (l: C['tat']) => void;
  p: [string, string];
  b: string;
}) {
  return (
    <Bl t={t} ab={l.length > 0} x={x}>
      {l.map((q) => {
        const P = (o: Partial<C['tat'][0]>) =>
          on(l.map((z) => (z.id === q.id ? { ...z, ...o } : z)));
        return (
          <div key={q.id} className="cx">
            <div className="lin nw">
              <Tx
                aria-label="Título"
                placeholder={p[0]}
                v={q.n}
                on={(n) => P({ n })}
                maxLength={60}
              />
              <IB n="x" s={16} t="Tirar" on={() => on(l.filter((z) => z.id !== q.id))} />
            </div>
            <Tx
              area
              rows={2}
              aria-label="Texto"
              placeholder={p[1]}
              v={q.x}
              on={(z) => P({ x: z })}
            />
          </div>
        );
      })}
      <button className="b s jsf" onClick={() => on([...l, { id: uid(), n: '', x: '' }])}>
        {b}
      </button>
    </Bl>
  );
}
/* ---------- itens ---------- */
function EItens() {
  const { up, open } = useApp(),
    [f, m] = useM(),
    v = medi(f),
    M = (id: string, o: Partial<It>) =>
      m({ it: f.it.map((z) => (z.id === id ? { ...z, ...o } : z)) }),
    cg = carga(f);
  return (
    <>
      <button className="b p gr" onClick={() => open(<Loja />)}>
        <Ln n="itens" s={20} />
        Abrir a loja
      </button>
      <button className="b gr" onClick={() => open(<Anom />)}>
        <Ln n="rit" s={20} />
        Objetos mágicos
      </button>
      <div className="g2">
        {v && <Ps l="Moedas" v={f.pc} b={99999} on={(pc) => m({ pc })} />}
        {f.t === 'a' && <Ps l="Armadura" v={f.pa} on={(pa) => m({ pa })} />}
        <Ps l="Carga sem penalidade" v={f.cap} on={(cap) => m({ cap })} />
      </div>
      <p className={`cta${cg > f.cap ? ' ru' : ''}`}>
        Carregando <b>{cg}</b> de {f.cap}.{cg > f.cap ? ' Está lento.' : ''}
        {f.cap !== f.at.f && f.modo !== 'livre' && (
          <button className="lk" onClick={() => m({ cap: f.at.f })}>
            Usar o dado de Físico, {f.at.f}
          </button>
        )}
      </p>
      {f.it.map((q) => (
        <div key={q.id} className="cx itx">
          <div className="lin nw">
            <Foto
              u={q.u}
              n={q.n}
              on={(u) =>
                up(
                  'foto',
                  (x) =>
                    ({
                      ...x,
                      it: x.it.map((z) => {
                        if (z.id !== q.id) return z;
                        const n = { ...z };
                        delete n.u;
                        return u ? { ...n, u } : n;
                      }),
                    }) as F,
                )
              }
            />
            <Tx aria-label="Item" placeholder="Item" v={q.n} on={(n) => M(q.id, { n })} />
            <Ps l="Espaços" h v={q.e} on={(e) => M(q.id, { e })} />
            <IB
              n="x"
              t={`Tirar ${q.n || 'item'}`}
              s={16}
              on={() => up('tirar item', (x) => larga(x, q.id))}
            />
          </div>
          <Tx
            aria-label="O que faz"
            placeholder="O que faz: dano RA+2"
            v={q.x}
            on={(x) => M(q.id, { x })}
          />
          <Tx
            area
            rows={2}
            aria-label="Como ele é"
            placeholder="Como ele é"
            v={q.d ?? descDe(q)}
            on={(d) => M(q.id, { d })}
          />
          <EdAn q={q} on={(o) => M(q.id, o)} />
          <details>
            <summary>Entender a regra</summary>
            <div className="ric">
              <Corpo q={{ ...q, d: ' ' }} />
            </div>
          </details>
        </div>
      ))}
      <button
        className="b jsf"
        onClick={() => m({ it: [...f.it, { id: uid(), n: '', e: 1, x: '' }] })}
      >
        Escrever um item
      </button>
    </>
  );
}
/* ---------- história ---------- */
function EHist() {
  const { up } = useApp(),
    [f, m] = useM();
  return (
    <>
      <Fd l="Resumo, uma ou duas linhas">
        <Tx area rows={2} v={f.resumo} on={(resumo) => m({ resumo })} />
      </Fd>
      <Fd l="História">
        <Tx area rows={8} v={f.hist} on={(hist) => m({ hist })} />
      </Fd>
      <p className="di">Ponha entre asteriscos o que quer *destacar*.</p>
      <Bl t="Relações">
        {f.t === 'a' &&
          f.modo !== 'livre' &&
          (() => {
            const u = f.rel.reduce(
                (t, q) => t + (q.cq || (f.modo === 'higan' && q.fa) ? 0 : Math.max(0, q.g)),
                0,
              ),
              t = f.at.e / 2;
            return (
              <p className={`cta${u === t ? ' ok' : u > t && f.modo === 'krampus' ? ' ru' : ''}`}>
                Iniciais: você usou <b>{u}</b> de {t} pontos. São metade do dado de Emoção.
                {f.modo === 'higan' ? ' Família não gasta ponto.' : ''}
              </p>
            );
          })()}
        {(
          [
            [
              false,
              'Vínculos iniciais',
              'Quem já fazia parte da vida antes da missão. Pode ser bom ou ruim.',
            ],
            [
              true,
              'Vínculos conquistados',
              'Quem ela conheceu ou ganhou na campanha, em cena, investigando ou cumprindo um gatilho. Não gasta ponto.',
            ],
          ] as const
        ).map(([cq, vt, vx]) => (
          <section key={vt} className="grid gap-3 vnc">
            <h4>{vt}</h4>
            <p className="di">{vx}</p>
            {f.rel
              .filter((q) => !!q.cq === cq)
              .map((q) => (
                <div key={q.id} className="cx">
                  <div className="lin nw">
                    <Foto
                      gente
                      u={q.u}
                      n={q.n}
                      on={(u, nome) =>
                        up(
                          'foto',
                          (x) =>
                            ({
                              ...x,
                              rel: x.rel.map((z) => {
                                if (z.id !== q.id) return z;
                                const n = { ...z, n: z.n || (nome ?? '').slice(0, 40) };
                                delete n.u;
                                return u ? { ...n, u } : n;
                              }),
                            }) as F,
                        )
                      }
                    />
                    <Tx
                      aria-label="Nome"
                      placeholder="Nome"
                      v={q.n}
                      on={(n) => m({ rel: f.rel.map((z) => (z.id === q.id ? { ...z, n } : z)) })}
                    />
                    <IB
                      n="x"
                      t="Tirar relação"
                      s={17}
                      on={() => m({ rel: f.rel.filter((z) => z.id !== q.id) })}
                    />
                  </div>
                  <Esc
                    o={RELN.map((n, i) => [i, n] as const)}
                    v={q.g}
                    on={(g) => m({ rel: f.rel.map((z) => (z.id === q.id ? { ...z, g } : z)) })}
                  />
                  <Esc
                    o={RELR.map((n, i) => [-1 - i, n] as const)}
                    v={q.g}
                    on={(g) => m({ rel: f.rel.map((z) => (z.id === q.id ? { ...z, g } : z)) })}
                  />
                  {!cq && f.modo === 'higan' && (
                    <button
                      type="button"
                      className={`ch${q.fa ? ' on' : ''}`}
                      aria-pressed={!!q.fa}
                      onClick={() =>
                        m({ rel: f.rel.map((z) => (z.id === q.id ? { ...z, fa: !z.fa } : z)) })
                      }
                    >
                      É da família
                    </button>
                  )}
                  {q.g < 0 && <p className="di">Relação ruim não gasta ponto e não soma dado.</p>}
                  <Tx
                    aria-label="O que sente"
                    placeholder="O que sente por essa pessoa"
                    v={q.x}
                    on={(x) => m({ rel: f.rel.map((z) => (z.id === q.id ? { ...z, x } : z)) })}
                  />
                  {q.us && (
                    <button
                      className="lk"
                      onClick={() =>
                        m({ rel: f.rel.map((z) => (z.id === q.id ? { ...z, us: false } : z)) })
                      }
                    >
                      Já usou nesta missão. Liberar
                    </button>
                  )}
                  <button
                    type="button"
                    className="lk"
                    onClick={() =>
                      m({
                        rel: f.rel.map((z) => (z.id === q.id ? { ...z, cq: !cq || undefined } : z)),
                      })
                    }
                  >
                    {cq ? 'Passar para os iniciais' : 'Passar para os conquistados'}
                  </button>
                </div>
              ))}
            <button
              className="b p jsf"
              onClick={() =>
                m({
                  rel: [
                    ...f.rel,
                    {
                      id: uid(),
                      n: '',
                      g: cq ? 0 : 1,
                      x: '',
                      us: false,
                      ...(cq ? { cq: true } : {}),
                    },
                  ],
                })
              }
            >
              {cq ? 'Pôr conquistado' : 'Pôr inicial'}
            </button>
          </section>
        ))}
      </Bl>
      <Bl
        t="Parte especial"
        ab={!!(f.secT || f.secX) || f.vis.l === 2}
        x="Um segredo, um juramento, como enfrentar. Aparece nas costas da folha."
      >
        <Fd l="Título">
          <Tx v={f.secT} on={(secT) => m({ secT })} placeholder="O segredo dela" />
        </Fd>
        <Fd l="Texto">
          <Tx area rows={3} v={f.secX} on={(secX) => m({ secX })} />
        </Fd>
        {(f.secT || f.secX || (f.t === 'a' && f.vis.l === 2)) && (
          <>
            <p className="lab">
              {f.secT || f.secX
                ? 'Linhas para escrever'
                : 'O pecado, nas costas da folha do Krampus'}
            </p>
            {f.secL.map((q, i) => (
              <Tx
                key={i}
                aria-label={`Linha ${i + 1}`}
                placeholder={`Linha ${i + 1}`}
                v={q}
                on={(v) => m({ secL: f.secL.map((z, j) => (j === i ? v : z)) })}
              />
            ))}
          </>
        )}
      </Bl>
      <Fd l="Anotações, não saem na folha">
        <Tx area rows={5} v={f.nota} on={(nota) => m({ nota })} />
      </Fd>
    </>
  );
}
/** As partes do editor, para o criador usar também. */
export const PARTES = {
  est: () => <ECria a="est" />,
  num: ENum,
  per: EPer,
  vida: EVida,
  itens: EItens,
  costas: EHist,
  img: EImg,
  vis: EVis,
};
/* ---------- criatura ---------- */
function ECria({ a }: { a: string }) {
  const [f, m] = useM(),
    c = f as C;
  if (a === 'id')
    return (
      <>
        <Fd l="Nome">
          <Tx v={c.nome} on={(nome) => m({ nome })} maxLength={60} className="gde" />
        </Fd>
        <Tipos v={c.cat} on={(cat) => m({ cat })} />
        <Ps l="Nível, zero não aparece" v={c.nv} on={(nv) => m({ nv })} />
        <EscEl
          v={c.ele}
          on={(ele) => m({ ele })}
          usa={(nome, desc) => m({ nome: c.nome || nome, desc })}
        />
        <EscEl2 v={c.el2} e={c.ele} on={(el2) => m({ el2 })} />
        <Escala v={c.gr} on={(gr) => m({ gr })} />
        <Tg
          l="Deixar escondida"
          x="Não aparece nas listas até você tocar em Escondidas"
          v={c.ocu}
          on={(ocu) => m({ ocu })}
        />
        <Fd l="Como é">
          <Tx area rows={4} v={c.desc} on={(desc) => m({ desc })} />
        </Fd>
        <Ops o={ICR.desc} v={c.desc} on={(q) => m({ desc: `${c.desc} ${q}.`.trim() })} />
      </>
    );
  if (a === 'ac')
    return (
      <>
        {c.ac.map((q, i) => (
          <div key={q.id} className="cx">
            <div className="lin nw">
              <Tx
                aria-label="Nome da ação"
                placeholder="Nome da ação"
                v={q.n}
                on={(n) => m({ ac: c.ac.map((z) => (z.id === q.id ? { ...z, n } : z)) })}
              />
              <IB n="sobe" t="Subir" s={17} d={!i} on={() => m({ ac: mover(c.ac, i, -1) })} />
              <IB
                n="x"
                t="Tirar ação"
                s={17}
                on={() => m({ ac: c.ac.filter((z) => z.id !== q.id) })}
              />
            </div>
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
                {perDe(c).map((p) => (
                  <option key={p.k} value={p.k}>
                    {p.n} (d{p.d})
                  </option>
                ))}
              </select>
            </Fd>
            <Esc
              l="Quando, na rodada"
              o={
                [
                  ['', 'Pelo teste'],
                  ['g', 'Geral'],
                  ['d', 'À distância'],
                  ['c', 'Corpo a corpo'],
                  ['r', 'Reação'],
                ] as const
              }
              v={(q.f ?? '') as ''}
              on={(z) =>
                m({
                  ac: c.ac.map((y) => {
                    if (y.id !== q.id) return y;
                    const n = { ...y };
                    delete n.f;
                    return z ? { ...n, f: z } : n;
                  }),
                })
              }
            />
            <Tx
              area
              rows={3}
              aria-label="O que faz"
              placeholder="Dano *RA+2*"
              v={q.x}
              on={(x) => m({ ac: c.ac.map((z) => (z.id === q.id ? { ...z, x } : z)) })}
            />
          </div>
        ))}
        <button
          className="b p jsf"
          onClick={() => m({ ac: [...c.ac, { id: uid(), n: '', t: 'luta', x: 'Dano *RA+2*.' }] })}
        >
          Criar ação
        </button>
        <div>
          <p className="lab">Prontas</p>
          <div className="opl">
            {ICR.ac.map(([n, t, x]) => (
              <button
                key={n}
                onClick={() =>
                  m({
                    ac: [...c.ac, { id: uid(), n, t, x }],
                    ...(c.per[t] > 4 ? {} : { per: { ...c.per, [t]: 8 as Dd } }),
                  })
                }
              >
                <b>{n}</b>
                <small>{x.replace(/\*/g, '')}</small>
              </button>
            ))}
          </div>
        </div>
      </>
    );
  return (
    <>
      <p className="di">O que ela faz a cada rodada. Depois da última, volta para a primeira.</p>
      {c.est.map((q, i) => (
        <div key={i}>
          <div className="lin nw ali">
            <Fd l={`Rodada ${i + 1}`} c="flex-1">
              <Tx v={q} on={(v) => m({ est: c.est.map((z, j) => (j === i ? v : z)) })} />
            </Fd>
            <IB
              n="x"
              t="Tirar rodada"
              s={17}
              on={() => m({ est: c.est.filter((_, j) => j !== i) })}
            />
          </div>
          <Ops o={ICR.est} v={q} on={(v) => m({ est: c.est.map((z, j) => (j === i ? v : z)) })} />
        </div>
      ))}
      {c.est.length < 6 && (
        <button className="b jsf" onClick={() => m({ est: [...c.est, ''] })}>
          Mais uma rodada
        </button>
      )}
      <ENt
        t="Táticas"
        x="Como ela pensa: quem ataca primeiro, de onde, com qual sequência. Sai na folha de Chefe."
        l={c.tat}
        on={(tat) => m({ tat })}
        p={['Alvo fácil', 'Vai em quem tem menos PD']}
        b="Pôr tática"
      />
      <ENt
        t="O que funciona contra ela"
        x="Armas, itens e ideias que ajudam ou atrapalham. Sai na folha de Chefe."
        l={c.eqp}
        on={(eqp) => m({ eqp })}
        p={['Óculos escuros', 'Um passo a mais contra o olhar']}
        b="Pôr item"
      />
      <Vence c={c} m={m} />
    </>
  );
}
/* ---------- imagem ---------- */
const Rg = ({
  l,
  v,
  a,
  b,
  on,
  u = '',
}: {
  l: string;
  v: number;
  a: number;
  b: number;
  on: (n: number) => void;
  u?: string;
}) => (
  <label className="rg">
    <span className="lab">
      {l}
      <b>
        {v}
        {u}
      </b>
    </span>
    <input type="range" min={a} max={b} value={v} onChange={(e) => on(Number(e.target.value))} />
  </label>
);
function EImg() {
  const { f, up, toast } = useApp(),
    im = f!.img,
    v = f!.vis,
    m = (o: Partial<Img>) => up('campo img', (x) => ({ ...x, img: { ...x.img, ...o } }) as F),
    V = (o: Partial<Vis>) => up('campo vis', (x) => ({ ...x, vis: { ...x.vis, ...o } }) as F),
    orig = useRef(im.op ? im.u : ''),
    [tol, setTol] = useState(28),
    [oc, setOc] = useState(false);
  const poe = async () => {
      const a = await pick('image/*');
      if (!a) return;
      setOc(true);
      try {
        const p = await preparaImg(a);
        orig.current = p.op ? p.u : '';
        m({ ...p, x: 0, y: 0, z: 100 });
      } catch (e) {
        toast((e as Error).message);
      }
      setOc(false);
    },
    tira = async (t: number) => {
      if (!orig.current) return;
      setOc(true);
      try {
        const p = await tiraFundo(orig.current, t);
        if (p.op) toast('Não achei o fundo. Aumente a força');
        m(p);
      } catch (e) {
        toast((e as Error).message);
      }
      setOc(false);
    };
  return (
    <>
      <button className="pimg" onClick={poe} disabled={oc}>
        {im.u ? <img src={im.u} alt="" /> : <Ln n="img" s={44} />}
        <b>{oc ? 'Um instante' : im.u ? 'Trocar imagem' : 'Pôr imagem'}</b>
        <small>PNG sem fundo fica igual às fichas do playtest</small>
      </button>
      {im.alt ? (
        <button
          className="b"
          onClick={() =>
            m({
              u: im.alt!.u,
              w: im.alt!.w,
              h: im.alt!.h,
              op: false,
              x: 0,
              y: 0,
              z: 100,
              alt: { u: im.u, w: im.w, h: im.h },
            })
          }
        >
          {im.h / Math.max(1, im.w) < im.alt.h / Math.max(1, im.alt.w)
            ? 'Usar o token de corpo inteiro'
            : 'Usar o retrato'}
        </button>
      ) : (
        im.u && (
          <button
            className="b s jsf"
            onClick={async () => {
              const a = await pick('image/*');
              if (!a) return;
              try {
                const p = await preparaImg(a);
                m({ alt: { u: p.u, w: p.w, h: p.h } });
              } catch (e) {
                toast((e as Error).message);
              }
            }}
          >
            Guardar uma segunda imagem para trocar
          </button>
        )
      )}
      {im.u && orig.current && (
        <div className="cx">
          <p>
            {im.op ? 'Essa imagem tem fundo. Dá para tentar tirar.' : 'Fundo tirado.'} Funciona
            melhor com fundo liso.
          </p>
          <Rg l="Força" v={tol} a={5} b={90} on={setTol} />
          <div className="lin">
            <button className="b" disabled={oc} onClick={() => tira(tol)}>
              Tirar o fundo
            </button>
            {!im.op && (
              <button className="b" onClick={async () => m(await preparaImg(orig.current))}>
                Voltar a original
              </button>
            )}
          </div>
        </div>
      )}
      <Rg l="Tamanho" v={im.z} a={40} b={260} u="%" on={(z) => m({ z })} />
      <Rg l="Lado" v={im.x} a={-700} b={700} on={(x) => m({ x })} />
      <Rg l="Altura" v={im.y} a={-900} b={600} on={(y) => m({ y })} />
      <div className="lin">
        <button className="b s" onClick={() => m({ x: 0, y: 0, z: 100 })}>
          Centralizar
        </button>
        {im.u && (
          <>
            <button className={`b s${im.es ? ' sel' : ''}`} onClick={() => m({ es: !im.es })}>
              Espelhar
            </button>
            <button className="b s" onClick={() => m({ u: '', op: false, alt: undefined })}>
              Tirar imagem
            </button>
          </>
        )}
      </div>
      <Tg l="Contorno aceso" v={!v.sem} on={(q) => V({ sem: !q })} />
      {!v.sem && <Rg l="Força da luz" v={v.bri} a={10} b={250} u="%" on={(bri) => V({ bri })} />}
      {im.u && <Esc l="Cor da imagem" o={TOM} v={v.tom} on={(tom) => V({ tom })} />}
      {!im.u && <Esc l="Sem imagem, mostrar a silhueta de" o={VUL} v={im.r} on={(r) => m({ r })} />}
    </>
  );
}
/* ---------- aparência ---------- */
/** Miniatura do modelo da folha. */
const Mini = ({ l, k }: { l: number; k?: string; c?: string }) => (
  <img className="mnm" src={mini(k ?? `m-${l}`)} alt="" loading="lazy" />
);
/** Galeria de modelos, em grupos. */
export const Gal = ({
  t,
  x,
  l,
  v,
  on,
}: {
  t: string;
  x?: string;
  l: Vis['l'][];
  v: number;
  on: (l: Vis['l']) => void;
}) => (
  <div className="gal">
    <h3>{t}</h3>
    {x && <p className="di">{x}</p>}
    <div className={`mds${l.length % 3 === 1 ? ' par' : ''}`}>
      {l.map((q) => (
        <button
          key={q}
          type="button"
          className={v === q ? 'on' : ''}
          aria-pressed={v === q}
          onClick={() => on(q)}
        >
          <Mini l={q} />
          <b>{NOL[q][0]}</b>
          <small>{NOL[q][1]}</small>
        </button>
      ))}
    </div>
  </div>
);
type M6 = (o: Partial<Vis>) => void;
const PADC = (f: F): Record<string, string> => {
  const v = f.vis,
    c = corF(f);
  return {
    cor: c,
    dad: c,
    let: v.claro ? '#161414' : '#ffffff',
    fun: v.claro ? '#f6f4ee' : '#04080b',
    mol: v.l === 3 ? '#e6dcdd' : c,
    rec: v.l === 3 || v.l === 5 ? '#a9dce6' : '#d8260c',
  };
};
const Temas = ({ f, m }: { f: F; m: M6 }) => (
  <div className="tms">
    {TEMAS.map(([n, t]) => {
      const v = f.vis,
        on = CAMPOS.every(([k]) => v[k] === t[k]) && v.claro === t.claro,
        fu = t.fun || (t.claro ? '#f6f4ee' : '#0a0a0a'),
        co = t.cor || (t.claro ? '#161414' : corF({ ...f, vis: { ...v, cor: '' } } as F));
      return (
        <button
          key={n}
          type="button"
          className={on ? 'on' : ''}
          aria-pressed={on}
          onClick={() => m(t)}
        >
          <span style={{ background: fu }}>
            <i style={{ background: co }} />
            <i style={{ background: t.dad || co }} />
            <i style={{ background: t.let || (t.claro ? '#000' : '#fff') }} />
            <i style={{ background: t.mol || co }} />
          </span>
          {n}
        </button>
      );
    })}
  </div>
);
const Cores = ({ f, m }: { f: F; m: M6 }) => {
  const v = f.vis,
    pad = PADC(f);
  return (
    <div className="cps">
      {CAMPOS.map(([k, n]) => (
        <label key={k}>
          <input
            type="color"
            value={(v[k] as string) || pad[k]}
            onChange={(e) => m({ [k]: e.target.value })}
          />
          <span>{n}</span>
          {v[k] ? (
            <button
              type="button"
              className="lk"
              onClick={(e) => {
                e.preventDefault();
                m({ [k]: '' });
              }}
            >
              Voltar
            </button>
          ) : (
            <small>da folha</small>
          )}
        </label>
      ))}
    </div>
  );
};
const Letras = ({ f, m }: { f: F; m: M6 }) => {
  const v = f.vis;
  return (
    <>
      <p className="lab">Letra do nome</p>
      <div className="fts">
        <button type="button" className={!v.fn ? 'on' : ''} onClick={() => m({ fn: '' })}>
          Da folha
        </button>
        {Object.entries(NF).map(([k, [fm, w, , n]]) => (
          <button
            key={k}
            type="button"
            className={v.fn === k ? 'on' : ''}
            title={n}
            style={{ fontFamily: `'${fm}'`, fontWeight: w }}
            onClick={() => m({ fn: k })}
          >
            {(f.nome || n).split(' ')[0]}
          </button>
        ))}
      </div>
      <p className="lab">Letra dos textos</p>
      <div className="fts">
        <button type="button" className={!v.ft ? 'on' : ''} onClick={() => m({ ft: '' })}>
          Da folha
        </button>
        {Object.entries(FTX).map(([k, [fm, n]]) => (
          <button
            key={k}
            type="button"
            className={`tx${v.ft === k ? ' on' : ''}`}
            style={{ fontFamily: `'${fm}'` }}
            onClick={() => m({ ft: k })}
          >
            {n}
          </button>
        ))}
      </div>
      <Rg l="Tamanho dos textos" v={v.tam} a={70} b={140} u="%" on={(tam) => m({ tam })} />
    </>
  );
};
/** Imagem atrás da folha, com desfoque e escurecimento. */
const Atras = ({ f, m }: { f: F; m: M6 }) => {
  const { toast } = useApp(),
    v = f.vis;
  return (
    <>
      <Cenarios f={f} on={m} />
      <div className="lin">
        <button
          type="button"
          className="b p"
          onClick={async () => {
            const a = await pick('image/*');
            if (!a) return;
            try {
              m({ fi: await preparaFundo(a, 1300) });
            } catch (e) {
              toast((e as Error).message);
            }
          }}
        >
          {v.fi ? 'Trocar a imagem' : 'Pôr uma imagem de fundo'}
        </button>
        {v.fi && (
          <button type="button" className="b" onClick={() => m({ fi: '' })}>
            Tirar
          </button>
        )}
      </div>
      {v.fi && (
        <>
          <Rg l="Desfoque" v={v.fb} a={0} b={20} on={(fb) => m({ fb })} />
          <Rg
            l={v.claro ? 'Clarear' : 'Escurecer'}
            v={v.fe}
            a={0}
            b={95}
            u="%"
            on={(fe) => m({ fe })}
          />
        </>
      )}
      <div className="cps">
        <label>
          <input
            type="color"
            value={v.fu2 || '#3a0d12'}
            onChange={(e) => m({ fu2: e.target.value })}
          />
          <span>Degradê embaixo</span>
          {v.fu2 ? (
            <button
              type="button"
              className="lk"
              onClick={(e) => {
                e.preventDefault();
                m({ fu2: '' });
              }}
            >
              Tirar
            </button>
          ) : (
            <small>nenhum</small>
          )}
        </label>
      </div>
      <Esc l="Textura" o={TEX} v={v.tex} on={(tex) => m({ tex })} />
    </>
  );
};
const Molda = ({ f, m }: { f: F; m: M6 }) => {
  const v = f.vis;
  return (
    <>
      <Esc l="Moldura" o={BRD} v={v.brd} on={(brd) => m({ brd })} />
      <Esc l="Marcas de PV e PD" o={PIPS} v={v.pip} on={(pip) => m({ pip })} />
      <Tg l="Fundo claro" v={v.claro} on={(claro) => m({ claro })} />
      <Tg l="Moldura da folha" v={!v.semM} on={(q) => m({ semM: !q })} />
      {v.l === 6 && (
        <Tg l="Etiquetas em pincelada" v={!v.reta} on={(q) => m({ reta: q ? undefined : true })} />
      )}
      <Tg l="Contorno aceso no retrato" v={!v.sem} on={(q) => m({ sem: !q })} />
    </>
  );
};
/** Os temas que a pessoa montou, e o passo a passo para montar outro. */
function Meus({ m, ed, setEd }: { m: M6; ed: Vz | null; setEd: (v: Vz | null) => void }) {
  const { f: f0, up, toast } = useApp(),
    f = f0!,
    [l, setL] = useState(visuais),
    antes = useRef(f.vis),
    poe = (x: Vz[]) => {
      if (gravaVis(x)) {
        setL(x);
        return true;
      }
      toast('Não coube na memória do navegador');
      return false;
    },
    cabeL = (q: Vis['l']) => (f.t === 'a' && SO_MON.includes(q) ? f.vis.l : q),
    usa = (v: Vis) => up('tema', (x) => ({ ...x, vis: { ...v, l: cabeL(v.l) } }) as F);
  const guarda = async () => {
    let mi = '';
    try {
      const b = await pngDe([folhaDe(f, 'frente')], 300, false, true);
      mi = await new Promise<string>((ok) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result));
        r.onerror = () => ok('');
        r.readAsDataURL(b);
      });
    } catch {
      /* sem miniatura */
    }
    const n: Vz = {
      id: ed!.id,
      n: ed!.n.trim() || `Meu tema ${l.length + 1}`,
      v: f.vis,
      ...(mi ? { m: mi } : {}),
    };
    if (poe(l.some((q) => q.id === n.id) ? l.map((q) => (q.id === n.id ? n : q)) : [n, ...l])) {
      setEd(null);
      toast('Tema guardado');
    }
  };
  if (ed)
    return (
      <section className="cx tmc">
        <h3>{l.some((q) => q.id === ed.id) ? 'Mudar tema' : 'Seu tema novo'}</h3>
        <p className="di">
          A folha muda enquanto você mexe. No fim, guarde para usar em qualquer ficha.
        </p>
        <Fd l="Nome do tema">
          <Tx
            v={ed.n}
            on={(n) => setEd({ ...ed, n })}
            maxLength={40}
            placeholder="Noite na Praça"
          />
        </Fd>
        <h4>1. Em cima de qual folha</h4>
        <div className="mds bas">
          {(f.t === 'c' ? [...MOL, ...OFL, ...PEL] : [...OFL, ...PEL]).map((q) => (
            <button
              key={q}
              type="button"
              className={f.vis.l === q ? 'on' : ''}
              aria-pressed={f.vis.l === q}
              onClick={() => m({ l: q, pos: {} })}
            >
              <Mini l={q} />
              <b>{NOL[q][0]}</b>
            </button>
          ))}
        </div>
        <h4>2. Fundo</h4>
        <Atras f={f} m={m} />
        <h4>3. Cores</h4>
        <Cores f={f} m={m} />
        <details>
          <summary>Partir de uma paleta pronta</summary>
          <Temas f={f} m={m} />
        </details>
        <h4>4. Letras</h4>
        <Letras f={f} m={m} />
        <h4>5. Moldura e marcas</h4>
        <Molda f={f} m={m} />
        <div className="lin gsv">
          <button className="b p" onClick={guarda}>
            Guardar tema
          </button>
          <button
            className="b"
            onClick={() => {
              up('tema', (x) => ({ ...x, vis: antes.current }) as F);
              setEd(null);
            }}
          >
            Desistir
          </button>
        </div>
      </section>
    );
  return (
    <div className="gal">
      <h3>Seus temas</h3>
      <p className="di">Monte o seu: folha, imagem de fundo, cores, letras e moldura.</p>
      <div className="mds">
        <button
          type="button"
          className="novo"
          onClick={() => {
            antes.current = f.vis;
            setEd({ id: uid(), n: '', v: f.vis });
          }}
        >
          <span aria-hidden="true">+</span>
          <b>Criar tema</b>
          <small>Começa do que está na folha</small>
        </button>
        {l.map((q) => (
          <div key={q.id} className="meu">
            <button type="button" onClick={() => usa(q.v)}>
              {q.m ? <img className="mnm" src={q.m} alt="" /> : <Mini l={q.v.l} />}
              <b>{q.n}</b>
              <small>{NOL[q.v.l]?.[0]}</small>
            </button>
            <div>
              <button
                className="lk"
                onClick={() => {
                  antes.current = f.vis;
                  usa(q.v);
                  setEd(q);
                }}
              >
                Mudar
              </button>
              <button
                className="lk"
                onClick={async () =>
                  toast(
                    (await download(
                      `tema-${slug(q.n)}.json`,
                      JSON.stringify({ app: 'segunda-ordem', v: 1, nome: q.n, visual: q.v }),
                    ))
                      ? 'Tema salvo'
                      : 'O arquivo não foi salvo',
                  )
                }
              >
                Baixar
              </button>
              <IB n="x" s={15} t={`Apagar ${q.n}`} on={() => poe(l.filter((z) => z.id !== q.id))} />
            </div>
          </div>
        ))}
      </div>
      <button
        className="b s jsf"
        onClick={async () => {
          const a = await pick('.json,application/json');
          if (!a) return;
          try {
            const q = lerVz(JSON.parse(await a.text()));
            if (!q) throw 0;
            if (poe([q, ...l])) toast(`${q.n} carregado`);
          } catch {
            toast('Esse arquivo não é um tema desta ficha.');
          }
        }}
      >
        Carregar um tema
      </button>
    </div>
  );
}
function EVis() {
  const { f: f0, up } = useApp(),
    f = f0!,
    v = f.vis,
    [ed, setEd] = useState<Vz | null>(null),
    m: M6 = (o) => up('campo vis', (x) => ({ ...x, vis: { ...x.vis, ...o } }) as F),
    po = (l: Vis['l']) => m({ l, pos: {} }),
    igual = (q: Vis) =>
      (Object.keys(q) as (keyof Vis)[]).every(
        (k) => ['pos', 'bg', 'bgv', 'fi', 'fb', 'fe', 'cen'].includes(k) || q[k] === v[k],
      ),
    Roupa = ({ t, x, l }: { t: string; x: string; l: [string, string, Vis][] }) => (
      <div className="gal">
        <h3>{t}</h3>
        <p className="di">{x}</p>
        <div className="mds">
          {l.map(([k, n, q]) => (
            <button
              key={k}
              type="button"
              className={igual(q) ? 'on' : ''}
              aria-pressed={igual(q)}
              onClick={() => m({ ...q, bg: v.bg, bgv: v.bgv, semE: v.semE, fi: '' })}
            >
              <Mini l={q.l} k={`v-${k}`} />
              <b>{n}</b>
              <small>{NOL[q.l][0]}</small>
            </button>
          ))}
        </div>
      </div>
    );
  const meus = <Meus m={m} ed={ed} setEd={setEd} />;
  if (ed) return meus;
  return (
    <>
      {meus}
      <Cenarios f={f} on={m} />
      <Gal
        t="Temas oficiais"
        x="Os dos playtests."
        l={f.t === 'c' ? [5, ...OFL] : OFL}
        v={v.l}
        on={po}
      />
      {f.t === 'c' && (
        <Gal
          t="Só para monstros"
          x="Folhas que os jogadores não usam."
          l={MOL.filter((q) => q !== 5)}
          v={v.l}
          on={po}
        />
      )}
      <Gal
        t="Temas personalizados"
        x="Feitos para esta ficha, cada um com a sua folha."
        l={PEL}
        v={v.l}
        on={po}
      />
      {f.t === 'c' &&
        Roupa({
          t: 'Monstros, só na aparência',
          x: 'As folhas de monstro com outra roupa.',
          l: VESTM(),
        })}
      {Roupa({
        t: 'Só na aparência',
        x: 'As mesmas folhas, com outra roupa. Troca cores, letra, moldura e textura.',
        l: VEST,
      })}
      <div>
        <h3>Cores</h3>
        <p className="di mb-2">Valem em qualquer folha.</p>
        <Temas f={f} m={m} />
      </div>
      <Bl t="Suas cores" ab={false} x="Mude uma por uma. O tema continua no resto.">
        <Cores f={f} m={m} />
      </Bl>
      <Bl
        t="Fundo"
        ab={!!v.fi}
        x="Ponha uma foto ou um desenho atrás da folha. O desfoque ajuda a ler o texto."
      >
        <Atras f={f} m={m} />
      </Bl>
      <Bl t="Letras" ab={false}>
        <Letras f={f} m={m} />
      </Bl>
      <Bl t="Moldura e marcas" ab={false}>
        <Molda f={f} m={m} />
      </Bl>
      <ESim />
      <EFundo />
      <button
        className="b jsf"
        onClick={() => up('visual', (x) => ({ ...x, vis: limpa(x.vis) }) as F)}
      >
        Voltar tudo ao original
      </button>
      <p className="hide">{corU(f)}</p>
    </>
  );
}

/* ---------- a folha da pessoa, de fundo ---------- */
function EFundo() {
  const { f: f0, up, arr, setArr } = useApp(),
    f = f0!,
    v = f.vis,
    V = (o: Partial<Vis>) => up('campo fundo', (x) => ({ ...x, vis: { ...x.vis, ...o } }) as F),
    B = BLOCOS[v.l],
    q = arr ? (v.pos[arr] ?? POS0) : POS0,
    P = (o: Partial<Pos>) =>
      up(
        'campo pos',
        (x) =>
          ({
            ...x,
            vis: {
              ...x.vis,
              pos: { ...x.vis.pos, [arr!]: { ...(x.vis.pos[arr!] ?? POS0), ...o } },
            },
          }) as F,
      ),
    w = v.l === 2 ? 500 : 1000;
  return (
    <Bl t="Mover as partes" ab={arr !== null}>
      {(v.bg || v.bgv) && (
        <button className="b s jsf" onClick={() => V({ bg: '', bgv: '', semE: false })}>
          Tirar a imagem de fundo
        </button>
      )}
      {B ? (
        <>
          <Tg
            l="Arrastar as partes da folha"
            x="Mova o nome, os atributos, as perícias e o resto direto na folha"
            v={arr !== null}
            on={(on) => setArr(on ? 'cab' : null)}
          />
          {arr !== null && B[arr] && (
            <div className="cx">
              <div className="lin">
                {Object.entries(B).map(([k, [n]]) => (
                  <button
                    key={k}
                    className={`b s${arr === k ? ' sel' : ''}`}
                    onClick={() => setArr(k)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <Rg l="Tamanho" v={q.z} a={40} b={200} u="%" on={(z) => P({ z })} />
              {(arr === 'per' || arr[0] === 'g') && (
                <Rg l="Espaço entre linhas" v={q.e} a={60} b={160} u="%" on={(e) => P({ e })} />
              )}
              <Rg l="Lado" v={q.x} a={-w} b={w} on={(x) => P({ x })} />
              <Rg l="Altura" v={q.y} a={-w} b={w} on={(y) => P({ y })} />
              <div className="lin">
                <button className="b s" onClick={() => P(POS0)}>
                  Voltar esta parte
                </button>
                <button className="b s" onClick={() => V({ pos: {} })}>
                  Voltar todas
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="di">Arrastar as partes não funciona neste modelo. Nos outros, sim.</p>
      )}
    </Bl>
  );
}
