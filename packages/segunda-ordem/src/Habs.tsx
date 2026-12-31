/* Habilidades: a lista, o criador e a biblioteca. */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { AT, DDS, HAB, TAG, VOC, pat, type Ak, type Dd, type Hb, type Uso } from './base';
import {
  FAZ,
  PFS,
  REC,
  corH,
  corPf,
  fazDe,
  icDe,
  recDe,
  noHigan,
  semRep,
  soPf,
  tpDe,
  type Pf,
  type Tp,
} from './classe';
import { Ih, PlacaH, Placa, Sy } from './Simb';
import { CompR } from './Rit';
import {
  SO_MON,
  apBase,
  aprim,
  comAp,
  ehAp,
  ehImp,
  etiq,
  nAt,
  perDe,
  poeH,
  uid,
  vazia,
  type F,
  type Hx,
} from './tipos';
import { ICR } from './prontos';
import { Pendentes } from './Poder';
import { habsV, meuvo } from './dados-meuvo';
import { DOS } from './dados-dossie';
import { HIG } from './dados-higan';
import { VIG } from './dados-vigilia';
import { AME, CASA, GEMEA, PERFIL } from './dados-casa';
import { TODOSP } from './dados-poder';
import { ONDES, PES, naFicha, pesDe } from './donos';
import { CriaUn } from './Unica';
import { gravaMinhas, minhas } from './minhas';
import { Medidor } from './Regua';
import {
  Busca,
  Dado,
  Esc,
  EscD,
  Etq,
  Fd,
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
const mv = <T,>(l: T[], i: number, d: number): T[] => {
  const n = [...l],
    j = i + d;
  if (j < 0 || j >= n.length) return l;
  [n[i], n[j]] = [n[j], n[i]];
  return n;
};
export function EHab() {
  const { f, up, open } = useApp(),
    l = f!.hab,
    [ab, setAb] = useState<string | null>(null),
    set = (g: (h: Hx[]) => Hx[]) => up('campo hab', (x) => ({ ...x, hab: g(x.hab) }) as F),
    M = (id: string, o: Partial<Hx>) =>
      set((h) => h.map((q) => (q.id === id ? { ...q, ...o } : q))),
    tira = (id: string, k: 'uso' | 'bar' | 't') =>
      set((h) =>
        h.map((q) => {
          if (q.id !== id) return q;
          const n = { ...q };
          delete n[k];
          return n;
        }),
      );
  return (
    <>
      {f!.t === 'a' && <Pendentes />}
      <div className="g2 hbt">
        <button className="b p gr" onClick={() => open(<CriaHab />)}>
          <Ln n="hab" s={19} />
          Criar habilidade
        </button>
        <button className="b gr" onClick={() => open(<Escolhe />)}>
          <Ln n="livro" s={19} />
          Escolher pronta
        </button>
        <button className="b gr" onClick={() => open(<CriaUn />)}>
          <Ln n="fav" s={19} />
          Habilidade única
        </button>
      </div>
      {!l.length && <p className="di">Nenhuma ainda.</p>}
      {l.length + f!.rit.length > 2 && !SO_MON.includes(f!.vis.l) && (
        <Esc
          l="Quantas por página da folha"
          o={
            [
              [0, 'A ficha decide'],
              [3, '3'],
              [4, '4'],
              [6, '6'],
              [8, '8'],
              [99, 'Todas na frente'],
            ] as const
          }
          v={f!.vis.hp as 0}
          on={(hp) => up('campo hp', (x) => ({ ...x, vis: { ...x.vis, hp } }) as F)}
        />
      )}
      <div className="hbl">
        {l.map((q, i) => {
          const o = ab === q.id;
          return (
            <article key={q.id} className={o ? 'on' : ''}>
              <header>
                <button
                  type="button"
                  className="hbn"
                  aria-expanded={o}
                  onClick={() => setAb(o ? null : q.id)}
                >
                  <Ln n={o ? 'desce' : 'dir'} s={18} />
                  <Ih n={q.n} s={24} />
                  <span>
                    <b>{q.n || 'Sem nome'}</b>
                    <small>
                      {[etiq(q), q.uso?.d && `+d${q.uso.d}`, q.bar && `${q.bar.m} espaços`]
                        .filter(Boolean)
                        .join(', ') || q.x.replace(/[*{}]|\[\d+\]/g, '').slice(0, 46)}
                    </small>
                  </span>
                </button>
                <IB n="sobe" t="Subir" s={16} d={!i} on={() => set((h) => mv(h, i, -1))} />
                <IB
                  n="desce"
                  t="Descer"
                  s={16}
                  d={i === l.length - 1}
                  on={() => set((h) => mv(h, i, 1))}
                />
                <IB
                  n="x"
                  t="Tirar habilidade"
                  s={16}
                  on={() => set((h) => h.filter((z) => z.id !== q.id))}
                />
              </header>
              {f!.t === 'a' && (q.ap || apBase(q)) && (
                <div className="apr">
                  <Tg
                    l={ehAp(q) ? 'Aprimorada' : 'Aprimorar'}
                    x={(q.ap || apBase(q))
                      .replace(/[*]|\[(\d+)\]/g, (_, d) => (d ? `d${d}` : ''))
                      .replace(/(\{i\})+/g, (z) => `${z.length / 3} espaços`)}
                    v={ehAp(q)}
                    on={(v) =>
                      up(
                        'aprimorar',
                        (x) =>
                          ({
                            ...x,
                            ...(q.n === 'Ímpeto'
                              ? { impM: v ? 5 : 3, imp: Math.min(x.imp, v ? 5 : 3) }
                              : {}),
                            hab: x.hab.map((z) =>
                              z.id === q.id ? aprim(z.ap ? z : { ...z, ap: apBase(z) }, v) : z,
                            ),
                          }) as F,
                      )
                    }
                  />
                </div>
              )}
              {o && (
                <div className="hbe">
                  <Fd l="Nome">
                    <Tx v={q.n} on={(n) => M(q.id, { n })} />
                  </Fd>
                  <Rich v={q.x} on={(x) => M(q.id, { x })} />
                  <Esc
                    l="Tipo"
                    o={[['', 'Nenhum'], ...TAG.map((t) => [t, t] as [string, string])]}
                    v={q.t ?? ''}
                    on={(t: string) => (t ? M(q.id, { t }) : tira(q.id, 't'))}
                  />
                  <EUso u={q.uso} on={(uso) => (uso ? M(q.id, { uso }) : tira(q.id, 'uso'))} />
                  <Tg
                    l="Habilidade única"
                    x="Só esta ficha tem. Sai marcada na folha"
                    v={!!q.un}
                    on={(v) => M(q.id, { un: v })}
                  />
                  {q.un && (
                    <Fd l="De onde veio">
                      <Tx v={q.og ?? ''} on={(og) => M(q.id, { og })} maxLength={160} />
                    </Fd>
                  )}
                  {!ehImp(q) && (
                    <>
                      <Tg
                        l="Tem barra de espaços"
                        x="Toque nos espaços da folha para encher"
                        v={!!q.bar}
                        on={(v) => (v ? M(q.id, { bar: { v: 0, m: 3 } }) : tira(q.id, 'bar'))}
                      />
                      {q.bar && (
                        <Ps
                          l="Quantos espaços"
                          v={q.bar.m}
                          a={1}
                          b={12}
                          on={(m) => M(q.id, { bar: { m, v: Math.min(q.bar!.v, m) } })}
                        />
                      )}
                    </>
                  )}
                  <button
                    className="lk"
                    onClick={() => {
                      gravaMinhas([{ ...q, id: uid() }, ...minhas().filter((z) => z.n !== q.n)]);
                      setAb(null);
                    }}
                  >
                    Guardar em Minhas para usar em outras fichas
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
/** Caixa de texto com botões que põem destaque, dado e símbolo. */
export function Rich({ v, on }: { v: string; on: (v: string) => void }) {
  const r = useRef<HTMLTextAreaElement>(null),
    poe = (a: string, b = '') => {
      const e = r.current!,
        i = e.selectionStart,
        j = e.selectionEnd;
      on(v.slice(0, i) + a + v.slice(i, j) + b + v.slice(j));
      setTimeout(() => {
        e.focus();
        e.setSelectionRange(i + a.length, j + a.length);
      }, 0);
    };
  return (
    <div className="rch">
      <p className="lab">O que faz</p>
      <div className="lin">
        <button className="ch" onClick={() => poe('*', '*')}>
          <b className="ca">Destaque</b>
        </button>
        {[4, 6, 8, 10, 12].map((d) => (
          <button key={d} className="ch dch" aria-label={`Pôr d${d}`} onClick={() => poe(`[${d}]`)}>
            <Dado d={d as Dd} s={26} />
          </button>
        ))}
        <button className="ch" onClick={() => poe('{i}')}>
          Ímpeto
        </button>
        <button className="ch" onClick={() => poe('{p}')}>
          PD
        </button>
        <button className="ch" onClick={() => poe('\n- ')}>
          Tópico
        </button>
      </div>
      <textarea
        ref={r}
        rows={5}
        aria-label="O que faz"
        value={v}
        onChange={(e) => on(e.target.value)}
      />
    </div>
  );
}
function OndeV({ u, on }: { u: Uso; on: (u: Uso) => void }) {
  const { f } = useApp(),
    ps = u.ps ?? [],
    sem = (o: Partial<Uso>) => {
      const n = { ...u, ...o };
      if (!n.at) delete n.at;
      if (!n.ps?.length) delete n.ps;
      on(n);
    };
  return (
    <>
      <Esc
        l="Vale em"
        o={[['', 'Tudo'], ...AT.map((q) => [q[0], nAt(f!, q[0])] as [string, string])]}
        v={u.at ?? ''}
        on={(a: string) => sem({ at: (a || undefined) as Ak | undefined, ps: [] })}
      />
      <details className="ops" open={ps.length > 0}>
        <summary>Só em algumas perícias</summary>
        <div className="lin">
          {perDe(f!).map((p) => (
            <button
              key={p.k}
              type="button"
              className={`ch${ps.includes(p.k) ? ' on' : ''}`}
              aria-pressed={ps.includes(p.k)}
              onClick={() =>
                sem({
                  at: undefined,
                  ps: ps.includes(p.k) ? ps.filter((z) => z !== p.k) : [...ps, p.k],
                })
              }
            >
              {p.n}
            </button>
          ))}
        </div>
      </details>
    </>
  );
}
function EUso({ u, on }: { u?: Uso; on: (u?: Uso) => void }) {
  const { f } = useApp();
  return (
    <div className="uso">
      <Tg
        l="Aparece na hora de rolar"
        x="Para somar dado, rolar de novo ou gastar PD"
        v={!!u}
        on={(v) => on(v ? { pd: 2, d: 4 } : undefined)}
      />
      {u && f?.t === 'a' && <Medidor u={u} p={pat(f.nv)} />}
      {u && (
        <div className="cx">
          <Ps l="Custa PD" v={u.pd ?? 0} b={40} on={(pd) => on({ ...u, pd })} />
          {!u.re && !u.mud && (
            <div>
              <p className="lab">Soma um dado</p>
              <div className="lin">
                <EscD l="Soma" v={u.d ?? (0 as Dd)} o={DDS} on={(d) => on({ ...u, d })} />
                {u.d && (
                  <button
                    className="lk"
                    onClick={() => {
                      const n = { ...u };
                      delete n.d;
                      on(n);
                    }}
                  >
                    Nenhum
                  </button>
                )}
              </div>
            </div>
          )}
          <Tg
            l="Rola um dado de novo"
            v={!!u.re}
            on={(re) => {
              const n = { ...u };
              delete n.d;
              delete n.mud;
              if (re) n.re = true;
              else delete n.re;
              on(n);
            }}
          />
          <Tg
            l="Gasta espaço da barra para mudar um dado em 1"
            v={!!u.mud}
            on={(mud) => {
              const n = { ...u };
              delete n.d;
              delete n.re;
              if (mud) n.mud = true;
              else delete n.mud;
              on(n);
            }}
          />
          <OndeV u={u} on={on} />
        </div>
      )}
    </div>
  );
}
/* ---------- criador ---------- */
const MD: [string, string, string][] = [
  ['dado', 'Somar um dado', 'Gasta PD e soma num teste'],
  ['re', 'Rolar de novo', 'Troca um resultado ruim'],
  ['cura', 'Curar', 'Devolve PV ou PD'],
  ['acao', 'Ação a mais', 'Age duas vezes'],
  ['sempre', 'Sempre ligada', 'Um bônus que não gasta nada'],
  ['dano', 'Mais dano', 'Seus golpes doem mais'],
  ['barra', 'Barra de espaços', 'Enche, e depois gasta'],
  ['livre', 'Do zero', 'Você escreve tudo'],
];
export function CriaHab({ nv }: { nv?: number }) {
  const { f, up, close, toast } = useApp(),
    [m, setM] = useState('dado'),
    [n, setN] = useState(''),
    [pd, setPd] = useState(2),
    [d, setD] = useState<Dd>(6),
    [u, setU] = useState<Uso>({}),
    [vz, setVz] = useState(''),
    [al, setAl] = useState('PV'),
    [no, setNo] = useState(2),
    [mm, setMm] = useState(3),
    [ga, setGa] = useState('falha em um teste'),
    [t, setT] = useState(''),
    [x, setX] = useState<string | null>(null);
  const nm = u.ps?.length
      ? u.ps.map((k) => perDe(f!).find((p) => p.k === k)?.n ?? k).join(' ou ')
      : u.at
        ? nAt(f!, u.at)
        : '',
    em = nm ? `*teste de ${nm}*` : '*teste*',
    V = vz ? `*Uma vez por ${vz}*, ` : '',
    g = (s: string) => (V ? V + s : s[0].toUpperCase() + s.slice(1)),
    pg = pd ? `gaste *${pd} PD* para ` : '',
    faz = (a: string, b: string) => (pd ? pg + a : b);
  const auto = (
      {
        dado: g(`em um ${em}, ${faz(`somar +[${d}].`, `some +[${d}].`)}`),
        re: g(
          `em um ${em}, ${faz('rolar *um dos dados* de novo.', 'role *um dos dados* de novo.')}`,
        ),
        cura: g(
          pd
            ? `gaste *uma ação e ${pd} PD* para recuperar [${d}] *${al}* de alguém ao seu alcance.`
            : `gaste *uma ação* para recuperar [${d}] *${al}* de alguém ao seu alcance.`,
        ),
        acao: g(faz('fazer *mais uma ação* na rodada.', 'faça *mais uma ação* na rodada.')),
        sempre: `Você soma +[${d}] em todo ${em}.`,
        dano: `Seus ataques${nm ? ` com *${nm}*` : ''} causam *+${no}* de dano.`,
        barra: `Você tem uma barra com *${mm} espaços*. Quando *${ga}*, enche um. Gaste um espaço para somar +[${d}] em um ${em}.`,
        livre: '',
      } as Record<string, string>
    )[m],
    tx = x ?? auto;
  const h: Hx = {
    id: 'novo',
    n: n || 'Nome da habilidade',
    x: tx,
    ...(t
      ? { t }
      : m === 'cura'
        ? { t: 'Ação' }
        : m === 'sempre' || m === 'dano'
          ? { t: 'Passiva' }
          : {}),
    ...(m === 'dado'
      ? { uso: { ...u, pd, d } }
      : m === 're'
        ? { uso: { ...u, pd, re: true } }
        : m === 'sempre'
          ? { uso: { ...u, d } }
          : {}),
    ...(m === 'barra' ? { bar: { v: 0, m: mm } } : {}),
  };
  const salva = () => {
    const q = { ...h, id: uid(), n: n || 'Habilidade nova' };
    up(
      'habilidade',
      (z) =>
        ({ ...z, hab: [...z.hab, q], ...(nv ? { pg: [...new Set([...z.pg, nv])] } : {}) }) as F,
    );
    gravaMinhas([{ ...q, id: uid() }, ...minhas().filter((z) => z.n !== q.n)]);
    toast('Na ficha, e guardada em Minhas');
    close();
  };
  return (
    <Mod
      t="Criar habilidade"
      w={960}
      foot={
        <button className="b p gr" onClick={salva}>
          Pôr na ficha
        </button>
      }
    >
      <div className="crh">
        <div className="grid gap-4">
          <Fd l="Nome">
            <Tx v={n} on={setN} className="gde" placeholder="Mão Firme" />
          </Fd>
          <div>
            <p className="lab">O que ela faz</p>
            <div className="opl m2">
              {MD.map(([k, a, b]) => (
                <button
                  key={k}
                  type="button"
                  className={m === k ? 'on' : ''}
                  aria-pressed={m === k}
                  onClick={() => {
                    setM(k);
                    setX(k === 'livre' ? tx : null);
                  }}
                >
                  <b>{a}</b>
                  <small>{b}</small>
                </button>
              ))}
            </div>
          </div>
          {['dado', 'cura', 'sempre', 'barra'].includes(m) && (
            <div>
              <p className="lab">Dado</p>
              <EscD l="Dado" v={d} o={DDS} on={setD} />
            </div>
          )}
          <div className="g2">
            {['dado', 're', 'cura', 'acao'].includes(m) && (
              <Ps l="Custa PD" v={pd} b={30} on={setPd} />
            )}
            {m === 'dano' && <Ps l="Dano a mais" v={no} a={1} b={20} on={setNo} />}
            {m === 'barra' && <Ps l="Espaços" v={mm} a={1} b={12} on={setMm} />}
          </div>
          {m === 'cura' && (
            <Esc
              l="Recupera"
              o={[
                ['PV', 'PV'],
                ['PD', 'PD'],
              ]}
              v={al}
              on={setAl}
            />
          )}
          {m === 'barra' && (
            <>
              <Fd l="Enche quando você">
                <Tx v={ga} on={setGa} />
              </Fd>
              <Seg
                o={
                  [
                    ['falha em um teste', 'Falha'],
                    ['leva dano', 'Leva dano'],
                    ['acerta um golpe', 'Acerta'],
                    ['ajuda alguém', 'Ajuda'],
                  ] as const
                }
                v={ga as 'leva dano'}
                on={setGa}
              />
            </>
          )}
          {['dado', 're', 'cura', 'acao'].includes(m) && (
            <Esc
              l="Limite"
              o={[
                ['', 'Sem limite'],
                ['rodada', 'Por rodada'],
                ['cena', 'Por cena'],
                ['missão', 'Por missão'],
              ]}
              v={vz}
              on={setVz}
            />
          )}
          {['dado', 're', 'sempre', 'dano', 'barra'].includes(m) && <OndeV u={u} on={setU} />}
          <Esc
            l="Tipo"
            o={[['', 'Nenhum'], ...TAG.map((q) => [q, q] as [string, string])]}
            v={t}
            on={setT}
          />
        </div>
        <div className="crp">
          <p className="lab">Como fica</p>
          <div className="pre">
            <Etq v={3}>{h.n}</Etq>
            {etiq(h) && <small>{etiq(h)}</small>}
            {h.bar && (
              <span className="impb mi">
                {Array.from({ length: h.bar.m }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            )}
            <div className="ric">
              <Ric t={tx || 'Escreva embaixo o que ela faz.'} />
            </div>
          </div>
          <Rich v={tx} on={setX} />
          {x !== null && m !== 'livre' && (
            <button className="lk" onClick={() => setX(null)}>
              Voltar ao texto automático
            </button>
          )}
        </div>
      </div>
    </Mod>
  );
}
/* ---------- escolher ---------- */
/** Uma habilidade na lista: símbolo e cor do perfil dela. */
export const Usa = ({ h }: { h: Hb }) => {
  const r = recDe(h),
    p = soPf(h);
  return p ? (
    <span className="usa" style={cvar(corPf(p))}>
      <Sy k={r ? REC[r][1] : PFS.find((q) => q[0] === p)![2]} s={16} />
      {r && !/^(Ímpeto|Análise|Avaliação|Prontidão)$/.test(h.n) ? `Usa ${REC[r][0]}` : `Só ${p}`}
    </span>
  ) : null;
};
export const HabC = ({
  h,
  on,
  ja,
  tag,
  fim,
  quem,
  mud,
}: {
  h: Hb;
  mud?: string;
  on?: () => void;
  ja: boolean;
  tag?: string;
  fim?: ReactNode;
  quem?: (n: string) => void;
}) => {
  const e = etiq(poeH(h)),
    D = pesDe(h),
    nf = naFicha(h);
  return (
    <article className={`${ja ? 'on' : ''}${soPf(h) ? ' prs' : ''}`} style={cvar(corH(h))}>
      <header>
        <PlacaH n={h.n} k={icDe(h)} c={corH(h)} s={42} />
        <span>
          <b>{h.n}</b>
          <small>
            {[tag ?? h.de, e.replace(/^./, (z) => z.toLowerCase())].filter(Boolean).join(', ')}
          </small>
        </span>
        {mud && <span className="mdn">Nível {mud}</span>}
      </header>
      {D.length > 0 && (
        <p className="don">
          <span>Oficial, de</span>
          {D.map((p) =>
            quem ? (
              <button
                key={p.n}
                type="button"
                className="ppe"
                title={`Ver as de ${p.n}`}
                onClick={() => quem(p.n)}
              >
                {p.n}
              </button>
            ) : (
              <b key={p.n}>{p.n}</b>
            ),
          )}
          {nf && <span>Na ficha: {nf}</span>}
        </p>
      )}
      <Usa h={h} />
      <div className="ric">
        <Ric t={h.x} />
        {h.ap && <Ric t={`*Aprimorada.* ${h.ap}`} />}
      </div>
      {(on || fim) && (
        <div className="lin">
          {on && (
            <button className={`b s${ja ? '' : ' p'}`} onClick={on}>
              {ja ? 'Tirar' : 'Pôr na ficha'}
            </button>
          )}
          {fim}
        </div>
      )}
    </article>
  );
};
type Sec = [string, string, string, Hb[], string];
/** nv: o nível que está esperando essa habilidade. */
export function Escolhe({ nv }: { nv?: number }) {
  const { f } = useApp();
  return (
    <Mod t="Escolher habilidade" w={980}>
      <Lista f={f!} nv={nv} />
    </Mod>
  );
}
/** Retratos dos personagens dos playtests. Tocar mostra só as habilidades daquela pessoa. */
function Gente({ v, on }: { v: string; on: (n: string) => void }) {
  return (
    <div className="grid gap-3">
      {ONDES.map((o) => (
        <div key={o}>
          <p className="lab">{o}</p>
          <div className="pgl">
            {PES.filter((p) => p.on === o).map((p) => (
              <button
                key={p.n}
                type="button"
                className={v === p.n ? 'on' : ''}
                aria-pressed={v === p.n}
                onClick={() => on(v === p.n ? '' : p.n)}
              >
                {p.u ? <img src={p.u} alt="" loading="lazy" /> : <i aria-hidden="true">{p.n[0]}</i>}
                <span>
                  <b>{p.n}</b>
                  <small>{p.oc}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
/** A aba Habilidades: todas, sem precisar abrir ficha. */
const porNv = (P: number) => [
  ...VOC.map((q) => q[2](P)),
  ...VOC.flatMap((q) => habsV(q[0], P).slice(1)),
  ...[...DOS, ...CASA, ...VIG].flatMap((q) => habsV(q.n, P)),
];
/** Habilidades cujo texto muda com o nível. */
let mud0: Set<string> | null = null;
const mudam = () =>
  (mud0 ??= (() => {
    const L = [0, 1, 2, 3].map((P) => new Map(porNv(P).map((h) => [h.n, h.x] as const)));
    return new Set([...L[0].keys()].filter((k) => L.some((m) => m.get(k) !== L[0].get(k))));
  })());
const NVS = [
  ['1', '1 e 2'],
  ['3', '3 a 5'],
  ['6', '6 a 8'],
  ['9', '9 e 10'],
] as const;
export function Compendio() {
  const [ab, setAb] = useState<'h' | 'r'>('h'),
    [n, setN] = useState('1'),
    [hg, setHg] = useState(false),
    f = useMemo(
      () => ({ ...vazia('Executor', hg ? 'higan' : 'krampus'), nv: Number(n), perf: '' }) as F,
      [n, hg],
    );
  return (
    <section className="grid gap-4 cpd">
      <h2 className="tcp">{ab === 'h' ? 'Habilidades' : 'Rituais'}</h2>
      <Seg
        o={
          [
            ['h', 'Habilidades'],
            ['r', 'Rituais'],
          ] as const
        }
        v={ab}
        on={setAb}
      />
      {ab === 'r' ? (
        <CompR />
      ) : (
        <>
          <p className="di">Procure por nome, efeito, vocação ou personagem.</p>
          <Lista key={String(hg)} f={f} comp nvs={[n, setN]} />
        </>
      )}
      {ab === 'h' && (
        <button type="button" className="lk" onClick={() => setHg(!hg)}>
          {hg ? 'Esconder as da campanha Higan' : 'Mostrar as da campanha Higan'}
        </button>
      )}
    </section>
  );
}
function Lista({
  f,
  nv,
  comp,
  nvs,
}: {
  f: F;
  nv?: number;
  comp?: boolean;
  nvs?: [string, (n: string) => void];
}) {
  const [som, setSom] = useState(false),
    MD = nvs ? mudam() : null,
    faixa = NVS.find((z) => z[0] === nvs?.[0])?.[1] ?? '',
    { up, toast } = useApp(),
    [dn, setDn] = useState(''),
    topo = useRef<HTMLDivElement>(null),
    quem = (n: string) => {
      setDn(n);
      setQ0('');
      if (n) setTimeout(() => topo.current?.scrollIntoView({ block: 'start' }), 0);
    },
    c = f.t === 'c',
    [q, setQ0] = useState(''),
    setQ = (z: string) => {
      setDn('');
      setQ0(z);
    },
    [g, setG] = useState(c ? 'Criatura' : ''),
    [tp, setTp] = useState<Tp | 'tudo'>(comp ? 'tudo' : 'perfil'),
    [pf, setPf] = useState<Pf | ''>(
      f.t === 'a' && PFS.some((z) => z[0] === f.perf) ? (f.perf as Pf) : '',
    ),
    [mi, setMi] = useState(minhas),
    P = pat(f.nv),
    tudo: Hb[] = [
      ...mi.map(
        (h) => ({ ...h, k: h.id, g: 'Minhas', de: 'Criada por você', bar: h.bar?.m }) as Hb,
      ),
      ...HAB.filter((h) => h.g !== 'Criadas').map((h) => {
        const z = PERFIL.find((q) => q.n === h.n && q.ap);
        return z ? { ...h, ap: z.ap } : comAp(h);
      }),
      ...(f.modo === 'higan' ? PERFIL.map(noHigan) : PERFIL),
      ...VOC.map((q) => ({ ...q[2](P) })),
      ...VOC.flatMap((q) => habsV(q[0], P).slice(1)),
      ...[
        ...meuvo().v,
        ...DOS,
        ...CASA.filter((z) => !GEMEA[z.n]),
        ...(f.modo === 'higan' ? HIG : []),
      ].flatMap((q) =>
        habsV(q.n, P).map((h) => ({
          ...h,
          vz: undefined,
          x: h.x
            .replace('Já está somado na ficha.', 'Some na aba PV e PD.')
            .replace(', já somado', ''),
        })),
      ),
      ...VIG.flatMap((q) => habsV(q.n, P)),
      ...TODOSP,
      ...HAB.filter((h) => h.g === 'Criadas'),
      ...AME,
      ...ICR.hab.map(([n, x]) => ({ k: 'c_' + n, g: 'Criatura', n, x, de: 'Criatura' })),
    ],
    pes = PES.find((p) => p.n === dn),
    doN = (h: Hb) =>
      pesDe(h)
        .map((p) => `${p.nn} ${p.on}`)
        .join(' '),
    dq = pes
      ? tudo.filter((h) => pesDe(h).includes(pes))
      : q
        ? tudo.filter((h) => PES.some((p) => hit(q, p.nn)) && pesDe(h).some((p) => hit(q, p.nn)))
        : [],
    dqN = new Set(dq.map((h) => h.n)),
    base = pes
      ? dq
      : g
        ? tudo.filter((h) => h.g === g)
        : [
            ...dq,
            ...semRep(
              tudo
                .filter((h) => h.g !== 'Criatura' || (c && !!q))
                .filter((h) => q || tp === 'tudo' || tpDe(h) === tp),
              f,
            ).filter((h) => !dqN.has(h.n)),
          ],
    sp = g === 'Criatura' || g === 'Minhas',
    bate = base
      .filter((h) => !som || !!MD?.has(h.n))
      .filter((h) => hit(q, h.n, h.x, h.de, h.g, doN(h), naFicha(h))),
    l = bate.filter((h) => sp || dq.includes(h) || !pf || !soPf(h) || soPf(h) === pf),
    fora = bate.length - l.length,
    BS = /^(Ímpeto|Avaliação|Análise|Prontidão)$/,
    dePf = (p: Pf): Sec[] => {
      const z = l.filter((h) => soPf(h) === p),
        u = z.filter((h) => recDe(h) === p && !BS.test(h.n)),
        o = z.filter((h) => !u.includes(h) && !BS.test(h.n)),
        b = z.filter((h) => BS.test(h.n));
      return [
        [`u${p}`, `Usam ${REC[p][0]}`, REC[p][1], u, corPf(p)],
        [`o${p}`, `Outras de ${p}`, PFS.find((w) => w[0] === p)![2], o, corPf(p)],
        [`b${p}`, `A habilidade do ${p}`, 'estrela', b, corPf(p)],
      ];
    },
    secs: Sec[] =
      sp || pes
        ? [['x', '', '', l, '']]
        : !q && !g && tp === 'perfil'
          ? (['Executor', 'Analista', 'Vigilante'] as Pf[])
              .filter((p) => !pf || p === pf)
              .flatMap(dePf)
          : FAZ.map(([k, n, ic]): Sec => [k, n, ic, l.filter((h) => fazDe(h) === k), '']),
    nn = (h: Hb) => f.hab.some((z) => z.n === h.n && z.x === h.x);
  return (
    <div className="grid gap-4">
      <div className="bfx">
        <Busca v={q} on={setQ} p="Buscar: cura, dano, Zuri" />
        {(q || dn) && (
          <button type="button" className="b s" onClick={() => setQ('')}>
            Limpar
          </button>
        )}
      </div>
      {f.t === 'a' && !sp && !q && (
        <details className="ops" open={comp || undefined}>
          <summary>Personagens dos playtests</summary>
          <div className="mt-2">
            <Gente v={dn} on={quem} />
          </div>
        </details>
      )}
      {q && <p className="di">{l.length === 1 ? '1 habilidade' : `${l.length} habilidades`}</p>}
      <div ref={topo} className="anc" />
      {pes && (
        <div className="pcb">
          {pes.u && <img src={pes.u} alt="" />}
          <div>
            <h3>{pes.nn}</h3>
            <p>{[pes.oc, pes.on].filter(Boolean).join(', ')}</p>
          </div>
          <button type="button" className="b s" onClick={() => setDn('')}>
            Ver todas
          </button>
        </div>
      )}
      {!pes && !sp && !q && f.t === 'a' && (
        <div>
          <p className="lab">Mostrar as habilidades de</p>
          <div className="pfs pfq">
            {PFS.map(([n, cor, ic]) => {
              const v = n === 'Todos' ? '' : n,
                on = pf === v;
              return (
                <button
                  key={n}
                  type="button"
                  className={on ? 'on' : ''}
                  aria-pressed={on}
                  style={cvar(cor)}
                  onClick={() => setPf(v)}
                >
                  <Placa k={ic} c={cor} s={36} />
                  <span>
                    <b>{n === 'Todos' ? 'Todos os perfis' : n}</b>
                    <small>
                      {n === 'Todos'
                        ? 'Sem esconder nada'
                        : f.perf === n
                          ? 'O seu perfil'
                          : `Usa ${REC[n][0]}`}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {!pes && !sp && !g && !q && (
        <div className="tls tps">
          {(
            [
              ...(comp ? [['tudo', 'Todas', 'Sem separar', 'livro'] as const] : []),
              [
                'perfil',
                'Do perfil',
                pf
                  ? `Mexem com ${REC[pf][0]} e o jeito do ${pf}`
                  : 'Mexem com Ímpeto, Análise ou Prontidão',
                'estrela',
              ],
              [
                'voc',
                'De vocação',
                'Já vêm com cada vocação. Avulsa, só se o mestre deixar',
                'folha',
              ],
              ['geral', 'Gerais', 'Qualquer pessoa pode pegar', 'dado'],
            ] as const
          ).map(([k, n, x, ic]) => (
            <button
              key={k}
              type="button"
              className={tp === k && !q ? 'on' : ''}
              aria-pressed={tp === k && !q}
              onClick={() => {
                setQ('');
                setTp(k);
              }}
            >
              <Sy k={ic} s={30} />
              <span>
                <b>{n}</b>
                <i>{x}</i>
              </span>
            </button>
          ))}
        </div>
      )}
      {!sp && fora > 0 && (
        <p className="fpf">
          {fora} {fora > 1 ? 'escondidas, porque são' : 'escondida, porque é'} de outros perfis.{' '}
          <button type="button" className="lk" onClick={() => setPf('')}>
            Mostrar
          </button>
        </p>
      )}
      {!pes && !q && (
        <details className="ops" open={sp || undefined}>
          <summary>De onde vem: {g || 'tudo'}</summary>
          <div className="lin mt-2">
            {[
              '',
              'Ato I',
              'Ato II',
              'Krampus',
              'Vigília',
              'Higan',
              'Perfil',
              'Vocações',
              'Poderes',
              'Criadas',
              'Minhas',
              'Criatura',
            ].map((z) => (
              <button
                key={z}
                type="button"
                className={`ch${g === z ? ' on' : ''}`}
                aria-pressed={g === z}
                onClick={() => {
                  setQ('');
                  setG(z);
                }}
              >
                {(
                  {
                    '': 'Tudo',
                    Vocações: 'Vocações homebrew',
                    Perfil: 'De perfil, homebrew',
                    Poderes: 'Exemplos de nível',
                  } as Record<string, string>
                )[z] ?? z}
              </button>
            ))}
          </div>
        </details>
      )}
      {nvs && (
        <div className="nvb">
          <p>
            <b>Ver com os números de qual nível</b> Só algumas habilidades de vocação mudam, e elas
            têm a marca <span className="mdn">Nível {faixa}</span>. As outras são iguais em qualquer
            nível.
          </p>
          <div className="lin">
            <Seg o={NVS} v={nvs[0] as '1'} on={nvs[1]} />
            <button
              type="button"
              className={`b s${som ? ' sel' : ''}`}
              aria-pressed={som}
              onClick={() => setSom(!som)}
            >
              {som ? 'Mostrar todas' : 'Só as que mudam'}
            </button>
          </div>
        </div>
      )}
      {!l.length && (
        <p className="vaz">
          {g === 'Minhas' && !q
            ? 'O que você criar fica guardado aqui.'
            : 'Nada assim. Tente outro perfil ou outra fonte.'}
        </p>
      )}
      {secs.map(([k, n, ic, z, cor]) => {
        return z.length ? (
          <section
            key={k}
            className={`grid gap-2${cor ? ' spf' : ''}`}
            style={cor ? cvar(cor) : undefined}
          >
            {n && (
              <h3 className="fzh">
                <Sy k={ic} s={24} />
                {n}
                <small>{z.length}</small>
              </h3>
            )}
            <div className="hls">
              {z.map((h) => {
                const t = nn(h);
                return (
                  <HabC
                    key={h.g + h.k}
                    h={h}
                    mud={MD?.has(h.n) ? faixa : undefined}
                    ja={!comp && t}
                    quem={f.t === 'a' ? quem : undefined}
                    on={
                      comp
                        ? undefined
                        : () => {
                            up(
                              'habilidade',
                              (x) =>
                                ({
                                  ...x,
                                  ...(!t && ehImp(h) ? { impM: /cinco/.test(h.x) ? 5 : 3 } : {}),
                                  ...(nv && !t ? { pg: [...new Set([...x.pg, nv])] } : {}),
                                  hab: t ? x.hab.filter((w) => w.n !== h.n) : [...x.hab, poeH(h)],
                                }) as F,
                            );
                            toast(t ? 'Tirada' : `${h.n} na ficha`);
                          }
                    }
                    fim={
                      h.g === 'Minhas' && (
                        <button
                          className="lk"
                          onClick={() => {
                            gravaMinhas(mi.filter((w) => w.id !== h.k));
                            setMi(minhas());
                          }}
                        >
                          Apagar
                        </button>
                      )
                    }
                  />
                );
              })}
            </div>
          </section>
        ) : null;
      })}
    </div>
  );
}
