/* Campanhas: a lista, a página de cada uma e a escolha das fichas. */
import { useEffect, useState } from 'react';
import { askConfirm } from './askDialog';
import { Carta } from './Carta';
import { CENAS } from './cenas';
import { gravaCamp, nomeLivre, novaCamp, tiraCamp, useCamps, type Camp } from './camp';
import { GIRA, TEM, porSobre } from './Tema';
import { PASTAS, daPasta, pasta } from './pastas';
import { slug } from './arq';
import { poeC, uid, type C, type F } from './tipos';
import { vultoDe } from './vulto';
import { Etq, Fd, IB, Mod, Seg, Tx, cvar, hit, useApp } from './ui';
export interface Lf {
  id: string;
  f: F;
}
type Tr = (i: string, f: F) => void;
const tema = (t: string) => TEM.find((q) => q[0] === t) ?? TEM[0],
  cena = (t: string) => {
    const z = tema(t)[4];
    return z ? { backgroundImage: `url(${CENAS[z][2]})`, filter: GIRA[tema(t)[0]] } : undefined;
  };
const Cara = ({ f }: { f: F }) => (
  <img src={f.img.u || vultoDe(f.img.r)[0]} alt="" className={f.img.u ? '' : 'sil'} />
);
/** Criar ou mudar: nome, tema e quem está nela. */
export function EditaCamp({
  c,
  k0 = 'a',
  l,
  ve,
  troca,
  fim,
}: {
  c?: Camp;
  k0?: 'a' | 'c';
  /** todas, até as escondidas */ l: Lf[];
  ve: Lf[];
  troca: Tr;
  fim?: (n: string) => void;
}) {
  const { close } = useApp(),
    [n, setN] = useState(c?.n ?? ''),
    [x, setX] = useState(c?.x ?? ''),
    [t, setT] = useState(c?.t ?? 'ordem'),
    [m, setM] = useState<string[]>(() =>
      c ? l.filter((q) => q.f.camp === c.n).map((q) => q.id) : [],
    ),
    [k, setK] = useState<'a' | 'c'>(k0),
    [b, setB] = useState(''),
    nm = n.trim(),
    dup = !!nm && (!nomeLivre(nm, c?.id) || (!!pasta(nm) && c?.n !== nm)),
    z = ve.filter((q) => q.f.t === k && hit(b, q.f.nome)),
    salva = () => {
      gravaCamp({ ...(c ?? novaCamp(nm)), n: nm, x, t });
      l.forEach((q) => {
        const e = m.includes(q.id),
          era = !!c && q.f.camp === c.n;
        if (e && q.f.camp !== nm) troca(q.id, { ...q.f, camp: nm });
        else if (!e && era) troca(q.id, { ...q.f, camp: '' });
      });
      close();
      fim?.(nm);
    };
  return (
    <Mod
      t={c ? 'Mudar pasta' : 'Nova pasta'}
      w={820}
      foot={
        <button className="b p gr" disabled={!nm || dup} onClick={salva}>
          {c ? 'Salvar' : 'Criar pasta'}
        </button>
      }
    >
      <div className="grid gap-4">
        <Fd l="Nome">
          <Tx
            v={n}
            on={setN}
            className="gde"
            maxLength={60}
            placeholder="Nome da campanha ou da pasta"
          />
        </Fd>
        {dup && <p className="cta ru">Já existe uma pasta com esse nome.</p>}
        <Fd l="Sobre o que é, se quiser">
          <Tx v={x} on={setX} area rows={2} maxLength={600} />
        </Fd>
        <div>
          <p className="lab">Visual</p>
          <div className="tmg mini">
            {TEM.map(([a, q, , cor]) => (
              <button
                key={a}
                type="button"
                className={t === a ? 'on' : ''}
                aria-pressed={t === a}
                style={cvar(cor)}
                onClick={() => setT(a)}
              >
                <i aria-hidden="true" style={cena(a)} />
                <span>
                  <b>{q}</b>
                </span>
              </button>
            ))}
          </div>
        </div>
        {ve.length > 0 && (
          <div className="grid gap-2">
            <p className="lab">Quem está nela</p>
            <div className="lin">
              <Seg
                o={
                  [
                    ['a', 'Personagens'],
                    ['c', 'Criaturas'],
                  ] as const
                }
                v={k}
                on={setK}
              />
              <div className="bus">
                <input
                  aria-label="Buscar ficha"
                  placeholder="Buscar"
                  value={b}
                  onChange={(e) => setB(e.target.value)}
                />
              </div>
            </div>
            {z.length ? (
              <div className="qmf">
                {z.map(({ id, f }) => {
                  const on = m.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={on ? 'on' : ''}
                      aria-pressed={on}
                      onClick={() => setM(on ? m.filter((q) => q !== id) : [...m, id])}
                    >
                      <Cara f={f} />
                      <span>
                        <b>{f.nome || 'Sem nome'}</b>
                        {f.camp && f.camp !== c?.n && <small>Hoje em {f.camp}</small>}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="di">
                Nenhuma aqui.
                {l.some((q) => q.f.ocu && q.f.t === k)
                  ? ' As escondidas só aparecem depois de tocar em Escondidas, na lista.'
                  : ''}
              </p>
            )}
          </div>
        )}
      </div>
    </Mod>
  );
}
/** Pôr uma ou várias fichas numa campanha. */
export function PoeCamp({ l, troca }: { l: Lf[]; troca: Tr }) {
  const { close, toast } = useApp(),
    cs = useCamps(),
    [n, setN] = useState(''),
    nm = n.trim(),
    poe = (c: string) => {
      l.forEach((q) => troca(q.id, { ...q.f, camp: c }));
      toast(c ? `Em ${c}` : 'Fora das pastas');
      close();
    };
  return (
    <Mod
      t={l.length === 1 ? `Pasta de ${l[0].f.nome || 'Sem nome'}` : `Pasta de ${l.length} fichas`}
      w={560}
    >
      <div className="grid gap-4">
        <div className="opl um">
          {[
            ...cs,
            ...PASTAS.filter((p) => !cs.some((q) => q.n === p.n)).map((p) => ({
              id: p.n,
              n: p.n,
              t: p.t,
              c: p.c,
            })),
          ].map((c) => {
            const on = l.every((q) => q.f.camp === c.n);
            return (
              <button
                key={c.id}
                type="button"
                className={on ? 'on' : ''}
                aria-pressed={on}
                style={cvar('c' in c ? c.c : tema(c.t)[3])}
                onClick={() => poe(c.n)}
              >
                <b>{c.n}</b>
              </button>
            );
          })}
          {l.some((q) => q.f.camp) && (
            <button type="button" onClick={() => poe('')}>
              <b>Nenhuma</b>
            </button>
          )}
        </div>
        <Fd l="Ou crie uma agora">
          <Tx v={n} on={setN} maxLength={60} placeholder="Nome da pasta" />
        </Fd>
        <button
          type="button"
          className="b p"
          disabled={!nm || !nomeLivre(nm) || !!pasta(nm)}
          onClick={() => {
            gravaCamp(novaCamp(nm));
            poe(nm);
          }}
        >
          Criar e pôr
        </button>
      </div>
    </Mod>
  );
}
export function Campanhas({
  l,
  ve,
  ab,
  setAb,
  verF,
  abre,
  troca,
  salva,
}: {
  l: Lf[];
  /** só o que aparece agora */ ve: Lf[];
  ab: string;
  setAb: (n: string) => void;
  verF: (f: F) => void;
  abre: (i: string) => void;
  troca: Tr;
  salva: (l: F[], n: string, ex: object) => void;
}) {
  const { open, setMesa, toast } = useApp(),
    cs = useCamps(),
    c = cs.find((q) => q.n === ab),
    pr = pasta(ab),
    t = c?.t ?? pr?.t ?? '';
  useEffect(() => {
    porSobre(t);
    return () => porSobre('');
  }, [t]);
  if (c) {
    const M = (o: Partial<Camp>) => gravaCamp({ ...c, ...o }),
      z = ve.filter((q) => q.f.camp === c.n),
      S = (i: string, o: object) => M({ s: c.s.map((q) => (q.id === i ? { ...q, ...o } : q)) }),
      secs = [
        ['a', 'Personagens'],
        ['c', 'Criaturas'],
      ] as const;
    return (
      <div className="grid gap-5">
        <header className="cph" style={cvar(tema(c.t)[3])}>
          <i aria-hidden="true" style={cena(c.t)} />
          <div>
            <button className="lk" onClick={() => setAb('')}>
              Todas as pastas
            </button>
            <h2>{c.n}</h2>
            {c.x && <p>{c.x}</p>}
            <div className="lin">
              <button
                className="b s p"
                onClick={() => open(<EditaCamp c={c} l={l} ve={ve} troca={troca} fim={setAb} />)}
              >
                Mudar
              </button>
              <button
                className="b s"
                onClick={() =>
                  salva(
                    l.filter((q) => q.f.camp === c.n).map((q) => q.f),
                    slug(c.n),
                    { campanha: c },
                  )
                }
              >
                Salvar em JSON
              </button>
              <button
                className="b s"
                onClick={async () => {
                  if (
                    !(await askConfirm({
                      title: `Apagar a pasta ${c.n}?`,
                      message:
                        'As fichas continuam na sua lista. As anotações e sessões são apagadas.',
                      confirmLabel: 'Apagar',
                      danger: true,
                    }))
                  )
                    return;
                  l.forEach((q) => {
                    if (q.f.camp === c.n) troca(q.id, { ...q.f, camp: '' });
                  });
                  tiraCamp(c.id);
                  setAb('');
                }}
              >
                Apagar pasta
              </button>
            </div>
          </div>
        </header>
        {secs.map(([k, n]) => {
          const w = z.filter((q) => q.f.t === k);
          return (
            <section key={k} className="grid gap-3">
              <div className="sfh">
                <h3 className="cmh">
                  {n}
                  <small>{w.length}</small>
                </h3>
                {k === 'c' && w.length > 0 && (
                  <button
                    className="b s"
                    onClick={() => {
                      setMesa((m) => w.reduce((y, q) => poeC(y, q.f as C), m));
                      toast('Na aba Mestre');
                    }}
                  >
                    Pôr todas no Mestre
                  </button>
                )}
              </div>
              {w.length ? (
                <div className="bib">
                  {w.map((q) => (
                    <Carta key={q.id} fixoN f={q.f} on={() => abre(q.id)} />
                  ))}
                </div>
              ) : (
                <p className="di">
                  {k === 'a' ? 'Ninguém ainda. Toque em Mudar para escolher.' : 'Nenhuma ainda.'}
                </p>
              )}
            </section>
          );
        })}
        <details className="ops" open={c.s.length > 0 || !!c.not || undefined}>
          <summary>Diário e anotações</summary>
          <div className="grid gap-5 mt-3">
            <section className="grid gap-3">
              <div className="sfh">
                <h3 className="cmh">
                  Diário<small>{c.s.length}</small>
                </h3>
                <button
                  className="b s"
                  onClick={() =>
                    M({
                      s: [
                        {
                          id: uid(),
                          n: `Sessão ${c.s.length + 1}`,
                          d: new Date().toLocaleDateString('pt-BR'),
                          x: '',
                        },
                        ...c.s,
                      ],
                    })
                  }
                >
                  Nova sessão
                </button>
              </div>
              {c.s.map((q) => (
                <article key={q.id} className="ses">
                  <div className="lin">
                    <input
                      aria-label="Título da sessão"
                      value={q.n}
                      maxLength={80}
                      onChange={(e) => S(q.id, { n: e.target.value })}
                    />
                    <input
                      aria-label="Data"
                      className="dta"
                      value={q.d}
                      maxLength={30}
                      onChange={(e) => S(q.id, { d: e.target.value })}
                    />
                    <IB
                      n="x"
                      t={`Apagar ${q.n || 'sessão'}`}
                      s={17}
                      on={async () => {
                        if (
                          !q.x ||
                          (await askConfirm({
                            title: `Apagar ${q.n || 'esta sessão'}?`,
                            message: 'O texto dela some.',
                            confirmLabel: 'Apagar',
                            danger: true,
                          }))
                        )
                          M({ s: c.s.filter((y) => y.id !== q.id) });
                      }}
                    />
                  </div>
                  <textarea
                    rows={4}
                    aria-label={`O que aconteceu em ${q.n}`}
                    placeholder="O que aconteceu, pistas achadas, vínculos ganhos"
                    value={q.x}
                    onChange={(e) => S(q.id, { x: e.target.value })}
                  />
                </article>
              ))}
              {!c.s.length && (
                <p className="di">
                  Uma entrada por sessão: o que aconteceu, pistas e vínculos ganhos.
                </p>
              )}
            </section>
            <section className="grid gap-3">
              <h3 className="cmh">Anotações</h3>
              <textarea
                rows={7}
                className="anx"
                aria-label="Anotações da campanha"
                placeholder="Lugares, ganchos, segredos"
                value={c.not}
                onChange={(e) => M({ not: e.target.value })}
              />
            </section>
          </div>
        </details>
      </div>
    );
  }
  if (pr) {
    const z = ve.filter((q) => q.f.camp === pr.n);
    return (
      <div className="grid gap-5">
        <header className="cph" style={cvar(pr.c)}>
          <i aria-hidden="true" style={cena(pr.t)} />
          <div>
            <button className="lk" onClick={() => setAb('')}>
              Todas as pastas
            </button>
            <h2>{pr.n}</h2>
            <p>{pr.x}</p>
          </div>
        </header>
        {(['a', 'c'] as const).map((k) => {
          const w = z.filter((q) => q.f.t === k),
            g = daPasta(pr.n, k);
          return w.length + g.length ? (
            <section key={k} className="grid gap-3">
              <h3 className="cmh">
                {k === 'a' ? 'Personagens' : 'Criaturas'}
                <small>{w.length + g.reduce((s, q) => s + q.l.length, 0)}</small>
              </h3>
              {w.length > 0 && (
                <>
                  <p className="lab">Suas</p>
                  <div className="bib">
                    {w.map((q) => (
                      <Carta key={q.id} fixoN f={q.f} on={() => abre(q.id)} />
                    ))}
                  </div>
                </>
              )}
              {g.map((q) => (
                <div key={q.t} className="grid gap-2">
                  {g.length > 1 && <p className="lab">{q.t}</p>}
                  <div className="bib">
                    {q.l.map((f) => (
                      <Carta key={f.nome} f={f} on={() => verF(f)} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ) : null;
        })}
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <div className="sfh">
        <h2>
          <Etq v={0}>Campanhas</Etq>
        </h2>
        <span className="flex-1" />
        <button
          className="b p"
          onClick={() => open(<EditaCamp l={l} ve={ve} troca={troca} fim={setAb} />)}
        >
          Nova pasta
        </button>
      </div>
      {cs.length > 0 && <h3 className="cmh">Suas</h3>}
      {cs.length ? (
        <div className="cpl">
          {cs.map((q) => {
            const z = ve.filter((y) => y.f.camp === q.n),
              a = z.filter((y) => y.f.t === 'a'),
              nc = z.length - a.length;
            return (
              <button
                key={q.id}
                type="button"
                style={cvar(tema(q.t)[3])}
                onClick={() => {
                  setAb(q.n);
                  scrollTo(0, 0);
                }}
              >
                <i aria-hidden="true" style={cena(q.t)} />
                <span>
                  <b>{q.n}</b>
                  <small>
                    {[
                      `${a.length} ${a.length === 1 ? 'personagem' : 'personagens'}`,
                      nc > 0 && `${nc} ${nc === 1 ? 'criatura' : 'criaturas'}`,
                      q.s.length > 0 && `${q.s.length} ${q.s.length === 1 ? 'sessão' : 'sessões'}`,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </small>
                  <span className="rtz">
                    {a.slice(0, 7).map((y) => (
                      <Cara key={y.id} f={y.f} />
                    ))}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="di">
          Cada campanha é uma pasta: junte nela os personagens e as criaturas que quiser, com o
          visual que escolher.
        </p>
      )}
      <h3 className="cmh">Prontas</h3>
      <div className="cpl">
        {PASTAS.map((q) => {
          const f = [...daPasta(q.n, 'a'), ...daPasta(q.n, 'c')].flatMap((g) => g.l),
            a =
              f.filter((y) => y.t === 'a').length +
              ve.filter((y) => y.f.camp === q.n && y.f.t === 'a').length,
            c =
              f.filter((y) => y.t === 'c').length +
              ve.filter((y) => y.f.camp === q.n && y.f.t === 'c').length;
          return (
            <button
              key={q.n}
              type="button"
              style={cvar(q.c)}
              onClick={() => {
                setAb(q.n);
                scrollTo(0, 0);
              }}
            >
              <i aria-hidden="true" style={cena(q.t)} />
              <span>
                <b>{q.n}</b>
                <small>
                  {[
                    a > 0 && `${a} ${a === 1 ? 'personagem' : 'personagens'}`,
                    c > 0 && `${c} ${c === 1 ? 'criatura' : 'criaturas'}`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </small>
                <span className="rtz">
                  {f.slice(0, 7).map((y) => (
                    <Cara key={y.nome} f={y} />
                  ))}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
/** A faixa de pastas em cima da lista de personagens ou de criaturas. */
export function Pastas({
  k,
  v,
  on,
  l,
  nova,
  muda,
}: {
  k: 'a' | 'c';
  v: string;
  on: (n: string) => void;
  l: Lf[];
  nova: () => void;
  muda: (c: Camp) => void;
}) {
  const cs = useCamps(),
    n = (p: string) =>
      l.filter((q) => q.f.camp === p && q.f.t === k).length +
      daPasta(p, k).reduce((s, g) => s + g.l.length, 0),
    L = [
      ...cs.map((c) => ({ n: c.n, c: tema(c.t)[3], m: true })),
      ...PASTAS.filter((p) => !cs.some((c) => c.n === p.n)).map((p) => ({
        n: p.n,
        c: p.c,
        m: false,
      })),
    ].filter((p) => p.m || n(p.n) > 0),
    c = cs.find((q) => q.n === v);
  return (
    <div className="pst9" role="group" aria-label="Pastas">
      <button type="button" className={!v ? 'on' : ''} aria-pressed={!v} onClick={() => on('')}>
        <b>Todas</b>
      </button>
      {L.map((p) => (
        <button
          key={p.n}
          type="button"
          className={v === p.n ? 'on' : ''}
          aria-pressed={v === p.n}
          style={cvar(p.c)}
          onClick={() => on(v === p.n ? '' : p.n)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M3 6h6l2 2.500h10V19H3z" fill="currentColor" />
          </svg>
          <b>{p.n}</b>
          <small>{n(p.n)}</small>
        </button>
      ))}
      <button type="button" className="nv9" onClick={nova}>
        <b>+ Nova pasta</b>
      </button>
      {c && (
        <button type="button" className="nv9" onClick={() => muda(c)}>
          <b>Mudar {c.n}</b>
        </button>
      )}
    </div>
  );
}
