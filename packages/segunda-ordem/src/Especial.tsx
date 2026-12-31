/* Perseguição e furtividade, com o placar de cada pessoa. */
import { useState } from 'react';
import type { Dd } from './base';
import { D, corU, perDe, perK, type Fu, type Lf1, type Lp1, type Pg } from './tipos';
import { ALG, FUS, PGS, dadosA } from './dados-especial';
import { agentes, type Qm } from './gente';
import { temC } from './dados-cond';
import { duas, par, perde, testa } from './teste';
import { rolaT } from './Rolar';
import { som } from './som';
import { Dado, Esc, EscD, Fd, IB, Info, Ln, Mod, Pn, Ps, Tg, Tx, cvar, useApp } from './ui';
const Av = ({ q }: { q: Qm }) =>
  q.f.img.u ? <img src={q.f.img.u} alt="" /> : <i>{(q.n || '?')[0]}</i>;
const folD = (q: Qm) =>
  Math.max(
    0,
    Math.floor(perK(q.f, 'vig').d / 2) -
      (temC(q.f, 'exausto') ? 99 : temC(q.f, 'fatigado') ? 2 : 0),
  );
/* ---------- perseguição ---------- */
function LinP({ q, l, p, M }: { q: Qm; l: Lp1; p: Pg; M: (o: Partial<Lp1>) => void }) {
  const [fo, setFo] = useState(0),
    [es, setEs] = useState(false),
    [k, setK] = useState('atle'),
    fim = p.me[p.me.length - 1],
    anda = (cor: boolean) => {
      const cu = es ? rolaT(`${l.es + 1}d4`) : 0,
        r = testa(
          q.f,
          k,
          p.dt,
          (es ? 1 : 0) - (cor ? 2 : 0),
          Array.from({ length: fo }, () => 6 as Dd),
        );
      som('dado');
      const g = r.ok ? (cor || r.cr ? duas(r) : r.ra) : r.rb;
      if (cu) q.g(perde(q.f, 'pv', cu));
      M({
        pa: l.pa + g,
        fo: l.fo - fo,
        es: l.es + (es ? 1 : 0),
        fez: true,
        u: `${r.v.join(', ')}: ${r.ok ? 'passou' : 'falhou'}, +${g}${cu ? `, e gastou ${cu} PV` : ''}`,
      });
      setFo(0);
      setEs(false);
    };
  return (
    <article
      className={`gt pgp${l.fora ? ' fora' : ''}${l.fez ? ' ok' : ''}`}
      style={cvar(corU(q.f))}
    >
      <header>
        <div className="gn">
          <b>{q.n}</b>
          <small>
            {l.fora
              ? p.mo === 'cai'
                ? 'A água levou'
                : 'Foi pego'
              : l.pa >= fim
                ? 'Está a salvo'
                : `${l.pa} de ${fim} pontos`}
          </small>
        </div>
        <span className="pgn">{l.pa}</span>
      </header>
      {l.u && <p className="di">{l.u}</p>}
      {!l.fora && l.pa < fim && !l.fez && !p.fim && (
        <>
          <div className="g2">
            <label className="fd">
              <span className="lab">Correndo com</span>
              <select value={k} onChange={(e) => setK(e.target.value)}>
                {perDe(q.f).map((z) => (
                  <option key={z.k} value={z.k}>
                    {z.n} (d{z.d})
                  </option>
                ))}
              </select>
            </label>
            <Ps l={`Dados de fôlego, tem ${l.fo}`} v={fo} b={l.fo} on={setFo} />
          </div>
          <Tg l="Esforço extra: um passo a mais" x={`Custa ${l.es + 1}d4 PV`} v={es} on={setEs} />
          <div className="lin">
            <button className="b p" onClick={() => anda(false)}>
              Avançar
            </button>
            <button className="b" onClick={() => anda(true)}>
              Cortar caminho
            </button>
            <button
              className="b"
              onClick={() =>
                M({ fo: Math.min(folD(q), l.fo + 2), fez: true, u: 'Recuperou o fôlego' })
              }
            >
              Tomar fôlego
            </button>
            <button className="b" onClick={() => M({ fez: true, u: 'Fez outra coisa' })}>
              Outra ação
            </button>
          </div>
        </>
      )}
      {(l.fez || l.fora) && !p.fim && (
        <button className="lk jsf" onClick={() => M({ fez: false, fora: false })}>
          Desfazer
        </button>
      )}
    </article>
  );
}
function Persegue({ p }: { p: Pg }) {
  const app = useApp(),
    { setMesa, open } = app,
    g = agentes(app),
    L = (q: Qm): Lp1 => p.L[q.id] ?? { pa: 0, fo: folD(q), es: 0, fez: false, fora: false, u: '' },
    S = (o: Partial<Pg>) => setMesa((m) => ({ ...m, pg: m.pg && { ...m.pg, ...o } })),
    fim = p.me[p.me.length - 1],
    me = p.me[Math.min(p.me.length, p.rod) - 1] ?? 0,
    [dest, setDest] = useState(''),
    [quem, setQuem] = useState('');
  const vira = () => {
      som('dado');
      const N = { ...p.L };
      let l = g.map((q) => ({ q, l: L(q) }));
      const tar = l.filter((z) => !z.l.fora && z.l.pa < me),
        ult = p.rod >= p.me.length,
        pega = p.mo === 'pega' && !ult ? tar.sort((a, b) => a.l.pa - b.l.pa).slice(0, 1) : tar;
      l = g.map((q) => ({ q, l: L(q) }));
      for (const { q, l: z } of l) {
        const foi = pega.some((w) => w.q.id === q.id);
        let u = '',
          fora = z.fora;
        if (p.mo === 'cai' && (foi || z.fora)) {
          const n = rolaT(p.da);
          q.g(perde(q.f, 'pv', n));
          fora = true;
          u = `Perdeu ${n} PV`;
        } else if (p.mo === 'pega' && foi) {
          fora = true;
          u = 'Foi alcançado';
        } else if (p.mo === 'dano' && foi) {
          const n = rolaT(p.da);
          q.g(perde(q.f, 'pv', n));
          u = `Ficou para trás e perdeu ${n} PV`;
        }
        N[q.id] = { ...z, fora, fez: false, u };
      }
      S({ L: N, rod: ult ? p.rod : p.rod + 1, fim: ult });
    },
    cab = () => {
      const v = g.filter((q) => !L(q).fora && L(q).pa < fim);
      if (!v.length) return;
      const a = v[D(v.length) - 1],
        r = v.filter((q) => q !== a),
        b = r.length ? r[D(r.length) - 1] : null,
        x = D(6),
        y = D(6);
      som('dado');
      a.g(perde(a.f, 'pv', x));
      if (b) b.g(perde(b.f, 'pd', y));
      S({
        L: {
          ...p.L,
          [a.id]: { ...L(a), u: `A boca de presas: perdeu ${x} PV` },
          ...(b ? { [b.id]: { ...L(b), u: `A cabeça de muitos olhos: perdeu ${y} PD` } } : {}),
        },
      });
    },
    carrega = () => {
      const a = g.find((q) => q.id === quem),
        b = g.find((q) => q.id === dest);
      if (!a || !b || a === b) return;
      const la = L(a),
        lb = L(b),
        de = Math.min(la.pa, lb.pa),
        r = testa(a.f, 'atle', p.dt, -1),
        n = r.ok ? r.ra : r.rb;
      som('dado');
      S({
        L: {
          ...p.L,
          [a.id]: { ...la, pa: de + n, fez: true, u: `Carregou ${b.n}: +${n}` },
          [b.id]: { ...lb, pa: Math.max(lb.pa, de + n), fez: true, u: `No colo de ${a.n}` },
        },
      });
    };
  return (
    <Pn
      t={p.n || 'Perseguição'}
      v={2}
      i={() =>
        open(
          <Info t="Como funciona a perseguição">
            <p>
              Cada um testa Atletismo por rodada. Quem passa soma o maior dado. Quem falha soma o
              menor.
            </p>
            <p>No fim da rodada, quem não chegou na meta dela sofre a consequência.</p>
            <p>
              <b>Fôlego.</b> Metade do dado de Vigor em d6, para somar nos testes. Tomar fôlego
              devolve dois.
            </p>
            <p>
              <b>Cortar caminho.</b> Dois passos a menos, e soma os dois maiores dados. Se falhar,
              soma só o menor.
            </p>
            <p>
              <b>Carregar.</b> Um passo a menos, e os dois terminam juntos.
            </p>
          </Info>,
        )
      }
      end={
        <>
          <button className="b s" onClick={() => open(<EdPg p={p} />)}>
            Mudar
          </button>
          <button className="b s" onClick={() => setMesa((m) => ({ ...m, pg: null }))}>
            Fechar
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        {p.x && <p>{p.x}</p>}
        <div className="pst">
          <div>
            {p.me.map(
              (x, i) =>
                x > 0 && (
                  <span
                    key={i}
                    className={i + 1 === p.rod ? 'on' : i + 1 < p.rod ? 'ja' : ''}
                    style={{ left: `${(x / fim) * 100}%` }}
                  >
                    <small>{x}</small>
                  </span>
                ),
            )}
            {g.map((q, i) => {
              const l = L(q);
              return (
                <b
                  key={q.id}
                  className={l.fora ? 'fora' : ''}
                  style={{
                    ...cvar(corU(q.f)),
                    left: `${Math.min(100, (l.pa / fim) * 100)}%`,
                    top: `${i * 34}px`,
                  }}
                  title={q.n}
                >
                  <Av q={q} />
                </b>
              );
            })}
          </div>
          <i style={{ height: g.length * 34 + 8 }} />
        </div>
        <p className="lead">
          {p.fim ? (
            'A corrida acabou.'
          ) : (
            <>
              Rodada <b>{p.rod}</b> de {p.me.length}.{' '}
              {me ? (
                <>
                  No fim dela, precisa ter <b>{me} pontos</b>.
                </>
              ) : (
                'Nesta, ninguém é pego.'
              )}
            </>
          )}
        </p>
        {!g.length ? (
          <p className="vaz">Ponha os agentes na aba Cena primeiro.</p>
        ) : (
          <div className="gts">
            {g.map((q) => (
              <LinP
                key={q.id}
                q={q}
                l={L(q)}
                p={p}
                M={(o) => S({ L: { ...p.L, [q.id]: { ...L(q), ...o } } })}
              />
            ))}
          </div>
        )}
        {g.length > 1 && !p.fim && (
          <details className="ops">
            <summary>Carregar alguém</summary>
            <div className="lin ali">
              <Fd l="Quem carrega">
                <select value={quem} onChange={(e) => setQuem(e.target.value)}>
                  <option value="">Escolha</option>
                  {g.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.n}
                    </option>
                  ))}
                </select>
              </Fd>
              <Fd l="Quem vai no colo">
                <select value={dest} onChange={(e) => setDest(e.target.value)}>
                  <option value="">Escolha</option>
                  {g.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.n}
                    </option>
                  ))}
                </select>
              </Fd>
              <button className="b" disabled={!quem || !dest || quem === dest} onClick={carrega}>
                Correr com os dois
              </button>
            </div>
          </details>
        )}
        <div className="lin">
          {!p.fim && g.length > 0 && (
            <button className="b p" onClick={vira}>
              Fim da rodada {p.rod}
            </button>
          )}
          {p.cab && !p.fim && (
            <button className="b" onClick={cab}>
              Ataque das cabeças
            </button>
          )}
          <button className="b" onClick={() => S({ L: {}, rod: 1, fim: false })}>
            Recomeçar
          </button>
        </div>
      </div>
    </Pn>
  );
}
function EdPg({ p }: { p: Pg | null }) {
  const { setMesa, close } = useApp(),
    [q, setQ] = useState<Pg>(p ?? { ...PGS[2], n: '', x: '' }),
    M = (o: Partial<Pg>) => setQ((z) => ({ ...z, ...o }));
  return (
    <Mod
      t="Montar perseguição"
      w={620}
      foot={
        <button
          className="b p gr"
          onClick={() => {
            setMesa((m) => ({ ...m, pg: q }));
            close();
          }}
        >
          Pôr na mesa
        </button>
      }
    >
      <div className="grid gap-4">
        <Fd l="Nome">
          <Tx v={q.n} on={(n) => M({ n })} placeholder="Fuga do hospital" />
        </Fd>
        <Fd l="O que está acontecendo">
          <Tx area rows={3} v={q.x} on={(x) => M({ x })} />
        </Fd>
        <Esc
          l="Lugar"
          o={
            [
              [7, 'Pista limpa, DT 7'],
              [10, 'Rua, DT 10'],
              [13, 'Mata, DT 13'],
              [16, 'Escombros, DT 16'],
            ] as const
          }
          v={q.dt as 7}
          on={(dt) => M({ dt })}
        />
        <div>
          <p className="lab">
            Quantos pontos precisa ter no fim de cada rodada. Zero: ninguém é pego
          </p>
          <div className="nums">
            {q.me.map((x, i) => (
              <Ps
                key={i}
                l={`Rodada ${i + 1}`}
                v={x}
                b={200}
                on={(v) => M({ me: q.me.map((z, j) => (j === i ? v : z)) })}
              />
            ))}
          </div>
          <div className="lin mt-2">
            <button
              className="b s"
              disabled={q.me.length >= 12}
              onClick={() => M({ me: [...q.me, (q.me[q.me.length - 1] ?? 0) + 8] })}
            >
              Mais uma rodada
            </button>
            <button
              className="b s"
              disabled={q.me.length < 2}
              onClick={() => M({ me: q.me.slice(0, -1) })}
            >
              Uma a menos
            </button>
          </div>
        </div>
        <Esc
          l="Quem fica para trás"
          o={
            [
              ['dano', 'Leva dano e continua'],
              ['cai', 'Cai e leva dano toda rodada'],
              ['pega', 'É pego'],
            ] as const
          }
          v={q.mo}
          on={(mo) => M({ mo })}
        />
        {q.mo !== 'pega' && (
          <Fd l="Dano">
            <Tx v={q.da} on={(da) => M({ da })} placeholder="1d6" />
          </Fd>
        )}
        <Tg
          l="Ataque das cabeças"
          x="Um botão que machuca uma pessoa e assusta outra a cada rodada"
          v={q.cab}
          on={(cab) => M({ cab })}
        />
      </div>
    </Mod>
  );
}
/* ---------- furtividade ---------- */
const max = (l: Lf1): Dd => l.e.reduce<Dd>((a, q) => (q.d > a ? q.d : a), 4);
function LinF({
  q,
  l,
  p,
  M,
  outros,
  dar,
}: {
  q: Qm;
  l: Lf1;
  p: Fu;
  M: (o: Partial<Lf1>, m?: Partial<Fu>) => void;
  outros: Qm[];
  dar: (id: string, i: number) => void;
}) {
  const [k, setK] = useState('furt'),
    [sel, setSel] = useState<number | null>(null),
    [rol, setRol] = useState<{ d: Dd; v: number }[] | null>(null),
    [pq, setPq] = useState(''),
    ar = p.ar[l.ar],
    sal = !ar,
    vis = l.ini && !l.e.length,
    dtE = p.de + 3 * l.ne,
    dtD = p.de + 3 * p.nd;
  const ini = () => {
      som('dado');
      const ds = par(q.f, k),
        e = ds.map((d) => ({ d, v: D(d) }));
      if (e[0].v === e[1].v && e[0].v >= 6) e.push({ d: e[0].d, v: D(e[0].d) });
      M({ e, ini: true, u: `Esconderijo: ${e.map((z) => z.v).join(' e ')}` });
    },
    esc = (di: boolean) => {
      const r = testa(q.f, di ? 'enga' : 'furt', di ? dtD : dtE);
      som('dado');
      if (r.ok) {
        setRol(r.d.map((d, i) => ({ d, v: r.v[i] })));
        M(
          {
            fez: true,
            ...(di ? {} : { ne: l.ne + 1 }),
            u: `${di ? 'Distraiu' : 'Achou um lugar melhor'}. Escolha um dado para guardar`,
          },
          di ? { nd: p.nd + 1 } : {},
        );
      } else
        M(
          {
            fez: true,
            ...(di ? {} : { ne: l.ne + 1 }),
            e: l.e.slice(1),
            u: `Falhou, ${r.tot} contra ${di ? dtD : dtE}${l.e.length ? ', e perdeu um dado' : ''}`,
          },
          di ? { nd: p.nd + 1 } : {},
        );
    },
    anda = (n: number) => {
      let a = l.ar,
        v = l.av + n;
      const A = p.ar[a];
      if (A && v >= A[1]) {
        a++;
        v = 0;
      }
      M({ ar: a, av: v, fez: true, u: a > l.ar ? `Passou: ${A[0]}` : `Avançou ${n}` });
    };
  return (
    <article className={`gt pgp${l.fez ? ' ok' : ''}${vis ? ' vis' : ''}`} style={cvar(corU(q.f))}>
      <header>
        <div className="gn">
          <b>{q.n}</b>
          <small>{sal ? 'Conseguiu passar' : `${ar[0]}: ${l.av} de ${ar[1]}`}</small>
        </div>
        <span className={`etv${vis ? ' on' : ''}`}>
          <Ln n={vis ? 'olho' : 'some'} s={20} />
          {!l.ini ? 'Falta se esconder' : vis ? 'Descoberto' : 'Escondido'}
        </span>
      </header>
      {l.u && <p className="di">{l.u}</p>}
      <div className="esd">
        {l.e.map((z, i) => (
          <button
            key={i}
            className={sel === i ? 'on' : ''}
            aria-label={`Dado de esconderijo ${z.v}`}
            onClick={() => setSel(sel === i ? null : i)}
          >
            <Dado d={z.d} s={50} v={z.v} />
          </button>
        ))}
      </div>
      {sel !== null && l.e[sel] && (
        <div className="cx">
          <p>
            Esse dado cai se quem procura tirar <b>{l.e[sel].v}</b>.
          </p>
          <div className="lin">
            <button
              className="b s"
              onClick={() => {
                M({ e: l.e.filter((_, i) => i !== sel) });
                setSel(null);
              }}
            >
              Descartar
            </button>
            {l.e.length > 1 &&
              outros.map((o) => (
                <button
                  key={o.id}
                  className="b s"
                  onClick={() => {
                    dar(o.id, sel);
                    setSel(null);
                  }}
                >
                  Dar para {o.n}
                </button>
              ))}
          </div>
          {l.e.length > 1 && outros.length > 0 && (
            <p className="di">Dar é chamar atenção: você perde esse dado e mais um.</p>
          )}
        </div>
      )}
      {rol && (
        <div className="cx">
          <p className="lab">Qual dado vira esconderijo, e de quem</p>
          {outros.length > 0 && (
            <select value={pq} aria-label="Para quem" onChange={(e) => setPq(e.target.value)}>
              <option value="">{q.n}</option>
              {outros.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.n}
                </option>
              ))}
            </select>
          )}
          <div className="esd">
            {rol.map((z, i) => (
              <button
                key={i}
                aria-label={`Guardar ${z.v}`}
                onClick={() => {
                  if (pq)
                    M(
                      {},
                      {
                        L: {
                          ...p.L,
                          [pq]: { ...(p.L[pq] ?? LF0), e: [...(p.L[pq]?.e ?? []), z], ini: true },
                        },
                      },
                    );
                  else M({ e: [...l.e, z], ini: true });
                  setRol(null);
                }}
              >
                <Dado d={z.d} s={50} v={z.v} />
              </button>
            ))}
          </div>
        </div>
      )}
      {!sal &&
        !p.fim &&
        (!l.ini ? (
          <div className="lin ali">
            <label className="fd flex-1">
              <span className="lab">Como se esconde</span>
              <select value={k} onChange={(e) => setK(e.target.value)}>
                {perDe(q.f).map((z) => (
                  <option key={z.k} value={z.k}>
                    {z.n} (d{z.d})
                  </option>
                ))}
              </select>
            </label>
            <button className="b p" onClick={ini}>
              Rolar esconderijo
            </button>
          </div>
        ) : (
          !l.fez && (
            <div className="lin">
              <button className="b p" onClick={() => anda(1)}>
                Avançar 1
              </button>
              <button className="b" onClick={() => anda(2)}>
                Avançar 2
              </button>
              <button className="b" onClick={() => esc(false)}>
                Esconder-se, DT {dtE}
              </button>
              <button className="b" onClick={() => esc(true)}>
                Distrair, DT {dtD}
              </button>
              <button
                className="b"
                onClick={() => M({ e: l.e.slice(1), fez: true, u: 'Fez barulho e perdeu um dado' })}
              >
                Ação barulhenta
              </button>
              <button
                className="b"
                onClick={() => M({ fez: true, u: 'Fez outra coisa, em silêncio' })}
              >
                Outra ação
              </button>
            </div>
          )
        ))}
      {l.fez && !p.fim && (
        <button className="lk jsf" onClick={() => M({ fez: false })}>
          Agir de novo
        </button>
      )}
    </article>
  );
}
const LF0: Lf1 = { e: [], ini: false, ar: 0, av: 0, ne: 0, fez: false, u: '' };
function Furtivo({ p }: { p: Fu }) {
  const app = useApp(),
    { setMesa, open } = app,
    g = agentes(app),
    L = (q: Qm) => p.L[q.id] ?? LF0,
    S = (o: Partial<Fu>) => setMesa((m) => ({ ...m, fu: m.fu && { ...m.fu, ...o } })),
    [dois, setDois] = useState<[number, number] | null>(null),
    em = g.filter((q) => L(q).ini && p.ar[L(q).ar]),
    alvo = g.find((q) => q.id === p.alvo);
  const corta = (N: Record<string, Lf1>, ids: string[], v: number[]) => {
    const o = { ...N };
    for (const i of ids) {
      const z = o[i] ?? LF0,
        e = z.e.filter((x) => !v.includes(x.v));
      if (e.length < z.e.length)
        o[i] = {
          ...z,
          e,
          u: e.length
            ? `Perdeu ${z.e.length - e.length} ${z.e.length - e.length > 1 ? 'dados' : 'dado'}`
            : 'Descoberto!',
        };
    }
    return o;
  };
  const fecha = (N: Record<string, Lf1>, t: string) => {
    let mk = p.mk,
      ex = '';
    const O: Record<string, Lf1> = {};
    let desc = 0;
    for (const q of g) {
      const z = N[q.id] ?? LF0;
      let u = z.u;
      if (z.ini && !z.e.length && p.ar[z.ar]) {
        desc++;
        if (p.dn) {
          const n = rolaT(p.dn);
          q.g(perde(q.f, 'pv', n));
          u = `Descoberto, perdeu ${n} PV`;
        }
      }
      O[q.id] = { ...z, fez: false, u };
    }
    if (mk && !desc) {
      mk--;
      ex = mk
        ? ` Ninguém à vista: sobram ${mk} marcadores.`
        : ' O último marcador sumiu. Agora ele pode ser ferido.';
    }
    S({ L: O, ult: t + ex, rod: p.rod + 1, alvo: '', mk, fim: p.mk > 0 && !mk });
  };
  const procura = () => {
    som('dado');
    const n = D(10);
    if (n === 1) {
      setDois([1, 2]);
      S({ ult: 'Diga dois números. Quem tiver um deles no esconderijo perde o dado.' });
      return;
    }
    if (n === 10 || !em.length) {
      fecha(p.L, 'Parou por um instante e não procurou.');
      return;
    }
    const um = em[D(em.length) - 1];
    if (n === 2) {
      S({ alvo: um.id, ult: `Chegou muito perto de ${um.n}. Ficar parado ou sair?` });
      return;
    }
    const so = n >= 8,
      ds = dadosA(n, p.pe, so ? max(L(um)) : 6),
      v = ds.map((d) => D(d));
    fecha(
      corta(p.L, so ? [um.id] : em.map((q) => q.id), v),
      `${ALG[n]}${so ? `: ${um.n}` : ''}. Rolou ${ds.length > 1 ? ds.length : ''}d${ds[0]} e tirou ${v.join(', ')}.`,
    );
  };
  return (
    <Pn
      t={p.n || 'Furtividade'}
      v={3}
      i={() =>
        open(
          <Info t="Como funciona a furtividade">
            <p>Cada um rola Furtividade e guarda os dados separados. Eles são o esconderijo.</p>
            <p>
              Todos agem, e depois quem procura rola. Cada número que ele tira derruba os dados
              iguais. Sem dados, a pessoa é descoberta.
            </p>
            <p>
              <b>Distrair</b> usa Enganação e pode dar um dado para um amigo. <b>Esconder-se</b>{' '}
              fica mais difícil a cada vez.
            </p>
            <p>Uma ação cuidadosa tem um passo a menos. Uma barulhenta custa um dado.</p>
          </Info>,
        )
      }
      end={
        <>
          <button className="b s" onClick={() => open(<EdFu p={p} />)}>
            Mudar
          </button>
          <button className="b s" onClick={() => setMesa((m) => ({ ...m, fu: null }))}>
            Fechar
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        {p.x && <p>{p.x}</p>}
        <p className="lead">
          {p.fim ? (
            'A caçada acabou.'
          ) : (
            <>
              Rodada <b>{p.rod}</b>. Quem procura tem Percepção d{p.pe}
              {p.mk > 0 && (
                <>
                  , e{' '}
                  <b>
                    {p.mk} {p.mk > 1 ? 'marcadores' : 'marcador'} de ódio
                  </b>
                </>
              )}
              .
            </>
          )}
        </p>
        {p.ult && (
          <p className="cta" role="status">
            {p.ult}
          </p>
        )}
        {dois && (
          <div className="cx">
            <div className="g2">
              <Ps l="Primeiro número" v={dois[0]} a={1} b={12} on={(v) => setDois([v, dois[1]])} />
              <Ps l="Segundo número" v={dois[1]} a={1} b={12} on={(v) => setDois([dois[0], v])} />
            </div>
            <button
              className="b p jsf"
              onClick={() => {
                fecha(
                  corta(
                    p.L,
                    em.map((q) => q.id),
                    dois,
                  ),
                  `Disse ${dois[0]} e ${dois[1]}.`,
                );
                setDois(null);
              }}
            >
              Falar os números
            </button>
          </div>
        )}
        {alvo && (
          <div className="lin">
            <button
              className="b p"
              onClick={() => {
                const n = rolaT('2d6');
                alvo.g(perde(alvo.f, 'pd', n));
                fecha(p.L, `${alvo.n} ficou parado e perdeu ${n} PD.`);
              }}
            >
              Ficar parado: 2d6 PD
            </button>
            <button
              className="b"
              onClick={() => {
                const z = L(alvo),
                  e = z.e.length > 1 ? [z.e.reduce((a, b) => (b.v > a.v ? b : a))] : [];
                fecha(
                  { ...p.L, [alvo.id]: { ...z, e } },
                  `${alvo.n} saiu de perto e ficou com ${e.length ? 'um dado só' : 'nenhum dado'}.`,
                );
              }}
            >
              Sair de perto: fica com um dado
            </button>
          </div>
        )}
        {!g.length ? (
          <p className="vaz">Ponha os agentes na aba Cena primeiro.</p>
        ) : (
          <div className="gts">
            {g.map((q) => (
              <LinF
                key={q.id}
                q={q}
                l={L(q)}
                p={p}
                outros={g.filter((z) => z !== q)}
                M={(o, m) => S({ ...m, L: { ...p.L, ...(m?.L ?? {}), [q.id]: { ...L(q), ...o } } })}
                dar={(id, i) => {
                  const a = L(q),
                    z = p.L[id] ?? LF0,
                    r = a.e.filter((_, j) => j !== i).slice(1);
                  S({
                    L: {
                      ...p.L,
                      [q.id]: { ...a, e: r, fez: true, u: 'Chamou atenção para si' },
                      [id]: { ...z, e: [...z.e, a.e[i]], ini: true, u: `Ganhou um dado de ${q.n}` },
                    },
                  });
                }}
              />
            ))}
          </div>
        )}
        <div className="lin">
          {!p.fim && !dois && !alvo && (
            <button className="b p" disabled={!em.length} onClick={procura}>
              Agora ele procura
            </button>
          )}
          <button
            className="b"
            onClick={() => {
              setDois(null);
              S({
                L: {},
                rod: 1,
                nd: 0,
                ult: '',
                alvo: '',
                fim: false,
                mk: FUS.find((z) => z.n === p.n)?.mk ?? p.mk,
              });
            }}
          >
            Recomeçar
          </button>
        </div>
      </div>
    </Pn>
  );
}
function EdFu({ p }: { p: Fu | null }) {
  const { setMesa, close } = useApp(),
    [q, setQ] = useState<Fu>(p ?? { ...FUS[2], n: '', x: '' }),
    M = (o: Partial<Fu>) => setQ((z) => ({ ...z, ...o }));
  return (
    <Mod
      t="Montar furtividade"
      w={620}
      foot={
        <button
          className="b p gr"
          onClick={() => {
            setMesa((m) => ({ ...m, fu: q }));
            close();
          }}
        >
          Pôr na mesa
        </button>
      }
    >
      <div className="grid gap-4">
        <Fd l="Nome">
          <Tx v={q.n} on={(n) => M({ n })} placeholder="A mansão da família" />
        </Fd>
        <Fd l="O que está acontecendo">
          <Tx area rows={3} v={q.x} on={(x) => M({ x })} />
        </Fd>
        <div>
          <p className="lab">Percepção de quem procura</p>
          <EscD l="Percepção" o={[4, 6, 8, 10, 12]} v={q.pe} on={(pe) => M({ pe })} />
        </div>
        <div className="nums">
          <Ps l="DT para se esconder" v={q.de} a={1} b={30} on={(de) => M({ de })} />
          <Ps l="Marcadores de ódio" v={q.mk} b={9} on={(mk) => M({ mk })} />
        </div>
        <div className="grid gap-2">
          <p className="lab">Áreas, e quantos avanços cada uma pede</p>
          {q.ar.map(([n, v], i) => (
            <div key={i} className="lin nw ali">
              <Tx
                aria-label="Área"
                v={n}
                on={(x) => M({ ar: q.ar.map((z, j) => (j === i ? [x, z[1]] : z)) })}
              />
              <Ps
                l="Avanços"
                h
                v={v}
                a={1}
                b={30}
                on={(x) => M({ ar: q.ar.map((z, j) => (j === i ? [z[0], x] : z)) })}
              />
              <IB
                n="x"
                s={16}
                t="Tirar área"
                on={() => q.ar.length > 1 && M({ ar: q.ar.filter((_, j) => j !== i) })}
              />
            </div>
          ))}
          <button
            className="b s jsf"
            disabled={q.ar.length >= 8}
            onClick={() => M({ ar: [...q.ar, ['Outra área', 3]] })}
          >
            Mais uma área
          </button>
        </div>
        <Tg
          l="Quem está descoberto leva 1d6 por rodada"
          v={!!q.dn}
          on={(v) => M({ dn: v ? '1d6' : '' })}
        />
      </div>
    </Mod>
  );
}
/** A aba das cenas especiais. */
export function Especiais() {
  const { mesa: m, setMesa, open } = useApp();
  return (
    <>
      {m.pg && <Persegue p={m.pg} />}
      {m.fu && <Furtivo p={m.fu} />}
      <Pn
        t="Perseguição"
        v={0}
        end={
          <button className="b s" onClick={() => open(<EdPg p={null} />)}>
            Montar
          </button>
        }
      >
        <div className="opl folg">
          {PGS.map((q) => (
            <button
              key={q.n}
              onClick={() => {
                setMesa((x) => ({ ...x, pg: structuredClone(q) }));
                scrollTo(0, 0);
              }}
            >
              <b>
                <Ln n="corre" s={19} /> {q.n}
              </b>
              <small>{q.x}</small>
            </button>
          ))}
        </div>
      </Pn>
      <Pn
        t="Furtividade"
        v={1}
        end={
          <button className="b s" onClick={() => open(<EdFu p={null} />)}>
            Montar
          </button>
        }
      >
        <div className="opl folg">
          {FUS.map((q) => (
            <button
              key={q.n}
              onClick={() => {
                setMesa((x) => ({ ...x, fu: structuredClone(q) }));
                scrollTo(0, 0);
              }}
            >
              <b>
                <Ln n="some" s={19} /> {q.n}
              </b>
              <small>{q.x}</small>
            </button>
          ))}
        </div>
      </Pn>
    </>
  );
}
