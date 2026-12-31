/* Criar personagem, em passos, com a folha mudando do lado. Dá para terminar em qualquer passo. */
import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { PERF, nmP } from './base';
import { folhaDe } from './folhas';
import { MODELOS, guia, mudaNv, poePerf } from './guia';
import { Gal, PARTES } from './Editor';
import { OFL, PEL } from './mini';
import { EHab } from './Habs';
import { VerTab } from './Poder';
import { VIS0, habP, lnF, usaP, vazia, type S } from './tipos';
import { Rasc, poeR, useR } from './Rascunho';
import { Cenarios } from './Cena';
import { Epoca } from './Epoca';
import { FOCOS, falta, orca } from './auto';
import { atrP, vidaP } from './pontos';
import { Talento } from './Vocs';
import { caraV, vocsT } from './dados-meuvo';
import { ESim, Placa } from './Simb';
import type { ComponentType } from 'react';
import { Etq, Fd, FolhaV, Ic, Ln, Mod, Ps, Ric, Tx, cvar, useApp } from './ui';
const PS: [string, string][] = [
  ['regra', 'Regras'],
  ['quem', 'Quem é'],
  ['tal', 'Vocação'],
  ['num', 'Atributos'],
  ['per', 'Perícias'],
  ['vida', 'PV e PD'],
  ['hab', 'Habilidades'],
  ['itens', 'Itens'],
  ['costas', 'História'],
  ['vis', 'Folha'],
];
const nova = (k: string, a?: S): S => {
  const m = MODELOS.find((q) => q.k === k)!,
    p = a && PERF.some((q) => q[0] === a.perf) ? a.perf : 'Executor';
  let s = vazia(p, m.modo, m.nv);
  s = {
    ...s,
    cap: m.modo === 'livre' ? 10 : 6,
    vis: { ...VIS0, l: m.l },
    ...(m.modo === 'livre' ? {} : { pv: 6, pvM: 6, pd: 6, pdM: 6 }),
  };
  return a
    ? {
        ...s,
        nome: a.nome,
        idade: a.idade,
        jog: a.jog,
        img: a.img,
        hist: a.hist,
        resumo: a.resumo,
        rel: a.rel,
      }
    : s;
};
export function Criar({ nome = '' }: { nome?: string }) {
  const d = useR(),
    app = useApp();
  useEffect(() => {
    if (!d) poeR({ f: { ...nova('kra'), nome }, k: 'kra', p: 0 });
  }, [d, nome]);
  return d ? (
    <Rasc>
      <Passos
        fim={() => {
          const s = d.f;
          poeR(null);
          app.nova(s, false, null);
        }}
      />
    </Rasc>
  ) : null;
}
function Passos({ fim }: { fim: () => void }) {
  const { up, upS, open } = useApp(),
    d = useR()!,
    s = d.f,
    i = d.p,
    k = PS[i][0],
    m = MODELOS.find((q) => q.k === d.k)!,
    topo = useRef<HTMLDivElement>(null),
    v = useDeferredValue(s),
    fo = useMemo(() => folhaDe(v, 'frente'), [v]),
    vai = (p: number) => {
      poeR({ ...d, p });
      setTimeout(() => topo.current?.scrollIntoView({ block: 'start' }), 0);
    },
    M = (o: Partial<S>) => up('', (x) => ({ ...x, ...o }) as S),
    dica = guia(s.modo, s.nv).find((q) => q.a === (k === 'quem' || k === 'tal' ? 'id' : k)),
    sub = s.nv > 0 && !['playtest', 'vigilia'].includes(m.modo),
    Parte = PARTES[k as 'num'] as ComponentType<{ rec?: string[] }>,
    fq = FOCOS.find((q) => q.k === d.fo),
    foco = (q: string) => poeR({ ...d, fo: d.fo === q ? undefined : q }),
    f0 = useRef({ k: d.k, f: s.at.f, e: s.at.e, a: s.pvM, b: s.pdM });
  /* a carga anda junto com o Físico, até a pessoa mudar na mão */
  useEffect(() => {
    const o = f0.current,
      n = { k: d.k, f: s.at.f, e: s.at.e, a: s.pvM, b: s.pdM };
    f0.current = n;
    if (o.k !== n.k || s.modo === 'livre') return;
    const x: Partial<S> = {};
    if (o.f !== n.f && s.cap === o.f) x.cap = n.f;
    /* o dado já entra no PV e no PD */ if (o.f !== n.f && o.a === n.a) {
      x.pvM = Math.max(1, n.a + n.f - o.f);
      x.pv = x.pvM;
    }
    if (o.e !== n.e && o.b === n.b) {
      x.pdM = Math.max(0, n.b + n.e - o.e);
      x.pd = x.pdM;
    }
    if (Object.keys(x).length) M(x);
  }, [s.at.f, s.at.e, s.pvM, s.pdM, d.k]);
  return (
    <div className="crn" style={cvar(m.c)} ref={topo}>
      <nav className="cps" aria-label="Passos">
        {PS.map(([a, n], j) => (
          <button
            key={a}
            type="button"
            className={j === i ? 'on' : j < i ? 'ok' : ''}
            aria-current={j === i ? 'step' : undefined}
            onClick={() => vai(j)}
          >
            {j + 1}. {n}
          </button>
        ))}
      </nav>
      <div className="cpg">
        <div className="cpp">
          {['tal', 'num', 'per', 'vida', 'hab'].includes(k) && (
            <Placar s={s} vai={(q) => vai(PS.findIndex((z) => z[0] === q))} k={k} />
          )}
          {k !== 'regra' && k !== 'vis' && dica && (
            <div className="ric cta">
              <Ric t={dica.x} />
            </div>
          )}
          {k === 'regra' && (
            <>
              <h2 className="cn">Quais regras você vai usar?</h2>
              <div className="mdl">
                {MODELOS.map((q) => (
                  <button
                    key={q.k}
                    type="button"
                    className={d.k === q.k ? 'on' : ''}
                    aria-pressed={d.k === q.k}
                    style={cvar(q.c)}
                    onClick={() =>
                      d.k !== q.k &&
                      poeR({ f: nova(q.k, s), k: q.k, p: 0, ...(d.fo ? { fo: d.fo } : {}) })
                    }
                  >
                    <Etq v={q.nv}>{q.n}</Etq>
                    <p>{q.x}</p>
                  </button>
                ))}
              </div>
              <p className="di">
                Trocar as regras refaz os números. Nome, foto e história continuam.
              </p>
              {sub && (
                <div className="lin ali">
                  <Ps
                    l="Começar no nível"
                    v={s.nv}
                    a={1}
                    b={10}
                    on={(nv) => upS('nível', (z) => mudaNv(z, nv))}
                  />
                  <button type="button" className="b s" onClick={() => open(<VerTab s={s} />)}>
                    Ver a tabela de níveis
                  </button>
                </div>
              )}
              <Epoca />
            </>
          )}
          {k === 'quem' && (
            <>
              <Fd l="Nome">
                <Tx v={s.nome} on={(nome) => M({ nome })} className="gde" maxLength={60} />
              </Fd>
              <div>
                <h3 className="mb-2">Como a pessoa age?</h3>
                <div className="mdl t3">
                  {PERF.map(([a, c, x]) => {
                    const h = habP(a, s.modo, s.nv)!;
                    return (
                      <button
                        key={a}
                        type="button"
                        className={s.perf === a ? 'on' : ''}
                        aria-pressed={s.perf === a}
                        style={cvar(c)}
                        onClick={() => upS('perfil', (z) => poePerf(z, a))}
                      >
                        <Etq v={2}>{a}</Etq>
                        <p>{x}.</p>
                        <div className="ric mn">
                          <b>{h.n}</b>
                          <Ric t={h.x} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <h3>No que ela é boa?</h3>
                <p className="di mb-2">
                  Se quiser uma ajuda, marque uma. A ficha só recomenda, e nada é preenchido.
                </p>
                <div className="fcs">
                  {FOCOS.map((q) => (
                    <button
                      key={q.k}
                      type="button"
                      className={d.fo === q.k ? 'on' : ''}
                      aria-pressed={d.fo === q.k}
                      style={cvar(q.c)}
                      onClick={() => foco(q.k)}
                    >
                      <Ic k={q.ic} s={30} />
                      <b>{q.n}</b>
                      <small>{q.x}</small>
                    </button>
                  ))}
                </div>
                {fq && (
                  <div className="cx rcf" style={cvar(fq.c)}>
                    <p className="lab">Vocações que combinam</p>
                    <div className="lin">
                      {vocsT()
                        .filter((z) => caraV(z.n).je === fq.k)
                        .slice(0, 12)
                        .map((z) => (
                          <span key={z.fo + z.n} className="rcv">
                            <Placa k={caraV(z.n).ic} c={caraV(z.n).cor} s={28} />
                            {z.n}
                          </span>
                        ))}
                    </div>
                    <p className="lab">Perícias que combinam</p>
                    <p>
                      {fq.per
                        .split(' ')
                        .filter((z) => usaP(s, z))
                        .slice(0, 6)
                        .map((z) => nmP(z, lnF(s)))
                        .join(', ')}
                      . Elas aparecem com uma estrela no passo Perícias.
                    </p>
                  </div>
                )}
              </div>
              {m.modo === 'livre' && (
                <Fd l="Ou escreva um perfil seu">
                  <Tx v={s.perf} on={(perf) => M({ perf })} />
                </Fd>
              )}
              <div className="g2">
                <Fd l="Idade">
                  <Tx v={s.idade} on={(idade) => M({ idade })} />
                </Fd>
                <Fd l="Quem joga">
                  <Tx v={s.jog} on={(jog) => M({ jog })} />
                </Fd>
              </div>
              <details className="ops">
                <summary>Pôr a foto agora</summary>
                <div className="grid gap-3 mt-2">
                  <PARTES.img />
                </div>
              </details>
            </>
          )}
          {k === 'tal' && (
            <>
              <Talento fo={d.fo} txt />
            </>
          )}
          {k === 'hab' && <EHab />}
          {Parte && k !== 'vis' && <Parte rec={fq?.per.split(' ')} />}
          {k === 'vis' && (
            <>
              <Gal t="Oficiais" l={OFL} v={s.vis.l} on={(l) => M({ vis: { ...s.vis, l } })} />
              <Gal t="Outros temas" l={PEL} v={s.vis.l} on={(l) => M({ vis: { ...s.vis, l } })} />
              <Cenarios f={s} on={(o) => M({ vis: { ...s.vis, ...o } })} />
              <ESim dr={false} />
              <p className="di">Cores e letras você muda depois, em Aparência.</p>
            </>
          )}
        </div>
        <aside>
          <FolhaV f={fo} t="Como está ficando" />
          <Resumo s={s} />
          <Falta s={s} />
        </aside>
      </div>
      <footer className="cpf">
        <button type="button" className="b" disabled={!i} onClick={() => vai(i - 1)}>
          Voltar
        </button>
        <button
          type="button"
          className="b cel"
          aria-label="Ver a folha"
          onClick={() => open(<Previa />)}
        >
          <Ln n="olho" s={20} />
        </button>
        <span className="flex-1" />
        {i < PS.length - 1 && (
          <button type="button" className="b" onClick={fim}>
            Criar já
          </button>
        )}
        <button
          type="button"
          className="b p"
          onClick={() => (i < PS.length - 1 ? vai(i + 1) : fim())}
        >
          {i < PS.length - 1 ? (
            <span>
              Próximo<span className="dsk">: {PS[i + 1][1]}</span>
            </span>
          ) : (
            'Criar personagem'
          )}
        </button>
      </footer>
    </div>
  );
}
const Resumo = ({ s }: { s: S }) => (
  <div className="cpr">
    <div>
      <small>Perfil</small>
      <b>{s.perf}</b>
    </div>
    <div>
      <small>Nível</small>
      <b>{s.nv}</b>
    </div>
    <div>
      <small>PV e PD</small>
      <b>
        {s.pvM} / {s.pdM}
      </b>
    </div>
    <div>
      <small>Habilidades</small>
      <b>{s.hab.length}</b>
    </div>
  </div>
);
const Falta = ({ s }: { s: S }) => {
  const l = falta(s);
  return (
    <p className={`cta fal${l.length ? '' : ' ok'}`}>
      {l.length ? `Ainda dá para pôr: ${l.join(', ')}.` : 'Está completa.'}
    </p>
  );
};
function Previa() {
  const d = useR(),
    s = d!.f;
  return (
    <Mod t="Como está ficando" w={900}>
      <div className="grid gap-3">
        <FolhaV f={folhaDe(s, 'frente')} t="Como está ficando" />
        <Resumo s={s} />
        <Falta s={s} />
      </div>
    </Mod>
  );
}

/** Quantos pontos já foram, de quantos, sempre no alto. */
function Placar({ s, vai, k }: { s: S; vai: (k: string) => void; k: string }) {
  const a = atrP(s),
    v = vidaP(s),
    o = orca(s),
    L: [string, string, number, string, number][] = [
      ...(a
        ? [
            ['num', 'Passos de atributo', a.u, String(a.t), a.f] as [
              string,
              string,
              number,
              string,
              number,
            ],
          ]
        : []),
      ...(o
        ? [
            [
              'per',
              'Passos de perícia',
              o.u,
              o.a === o.b ? String(o.a) : `${o.a} a ${o.b}`,
              o.u < o.a ? o.a - o.u : o.u > o.b ? o.b - o.u : 0,
            ] as [string, string, number, string, number],
          ]
        : []),
      ...(v
        ? [
            ['vida', 'Pontos de PV e PD', v.u, String(v.t), v.f] as [
              string,
              string,
              number,
              string,
              number,
            ],
          ]
        : []),
    ];
  return L.length ? (
    <div className="plc">
      {L.map(([q, n, u, t, f]) => (
        <button
          key={q}
          type="button"
          className={`${f > 0 ? '' : f < 0 ? 'ru' : 'ok'}${k === q ? ' on' : ''}`}
          onClick={() => vai(q)}
        >
          <small>{n}</small>
          <b>
            {u} de {t}
          </b>
        </button>
      ))}
    </div>
  ) : null;
}
