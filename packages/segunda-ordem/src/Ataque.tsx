/* Ataque de ponta a ponta: quem, com o quê, em quem. A conta do dano já desconta redução e armadura. */
import { useState } from 'react';
import { AT, DDS, type Ak, type Dd } from './base';
import { bonusDe } from './Cartao';
import { acha } from './gente';
import { naoAge, temC } from './dados-cond';
import { perK, uid, type C, type F, type Mesa, type Pt, type S } from './tipos';
import { duas, par, perde, testa } from './teste';
import type { Rol } from './Rolar';
import { som } from './som';
import { Dado, Esc, Mod, Ps, Tg, cvar, useApp, type App } from './ui';
import { Rosto, useFoto } from './Rosto';
interface Ar {
  k: string;
  n: string;
  p: string;
  b: number;
  rb: boolean;
  x: string;
}
const longe = (x: string) => /dist[âa]ncia|de fogo|arco|besta|tiro|arremess/i.test(x);
/** Tudo com que a pessoa ou a criatura pode atacar. */
export const armas = (f: F): Ar[] => {
  const l: Ar[] = [];
  if (f.t === 'c')
    for (const q of (f as C).ac) {
      const b = bonusDe(q.x);
      if (q.t || b !== null)
        l.push({
          k: q.id,
          n: q.n || 'Ataque',
          p: q.t || (longe(q.x) ? 'pont' : 'luta'),
          b: b ?? 0,
          rb: /RB/.test(q.x) && !/RA/.test(q.x),
          x: q.x,
        });
    }
  for (const q of f.it) {
    const b = bonusDe(q.x);
    if (b !== null || /dano R[AB]/.test(q.x))
      l.push({
        k: q.id,
        n: q.n,
        p: longe(q.x.split(',')[0]) ? 'pont' : 'luta',
        b: b ?? 0,
        rb: /dano RB/.test(q.x),
        x: q.x,
      });
  }
  l.push({
    k: 'mao',
    n: 'Desarmado',
    p: 'luta',
    b: 0,
    rb: true,
    x: 'Usa o menor número que saiu.',
  });
  return l;
};
/** O que a situação do alvo muda no ataque. */
const doAlvo = (a: F | null, p: string): { n: number; d: Dd[]; x: string[] } => {
  const r = { n: 0, d: [] as Dd[], x: [] as string[] };
  if (!a) return r;
  if (temC(a, 'caido') && p === 'luta') {
    r.n++;
    r.x.push('Alvo caído: um passo a mais');
  }
  if (['paralisado', 'indefeso', 'inconsciente'].some((k) => temC(a, k))) {
    r.d.push(10);
    r.x.push('Alvo indefeso: soma d10');
  }
  if (temC(a, 'invisivel')) {
    r.n -= 2;
    r.x.push('Alvo invisível: dois passos a menos');
  }
  return r;
};
export const anota = (m: Mesa, t: string): Mesa => ({
  ...m,
  log: [`R${m.rod}. ${t}`, ...m.log].slice(0, 60),
});
/** Tira o dano de quem está na cena, com o que ele tem na ficha. */
export function aplica(app: App, l: Mesa['dn']) {
  const soma = new Map<string, { n: number; ar: number }>();
  for (const q of l) {
    const v = soma.get(q.a) ?? { n: 0, ar: 0 };
    soma.set(q.a, { n: v.n + q.n, ar: v.ar + (q.ar ? 1 : 0) });
  }
  const cai: string[] = [];
  soma.forEach((v, id) => {
    const p = app.mesa.pt.find((q) => q.id === id);
    if (!p) return;
    const { f, grava } = acha(app, p);
    if (p.pv > 0 && p.pv - v.n <= 0) cai.push(p.n);
    if (f) grava({ ...perde(f, 'pv', v.n), pa: Math.max(0, f.pa - v.ar) } as F);
    else
      app.setMesa((m) => ({
        ...m,
        pt: m.pt.map((q) => (q.id === id ? { ...q, pv: Math.max(0, q.pv - v.n) } : q)),
      }));
  });
  const ids = new Set(l.map((q) => q.id));
  app.setMesa((m) =>
    cai.reduce((z, n) => anota(z, `${n} ficou com 0 PV.`), {
      ...m,
      dn: m.dn.filter((q) => !ids.has(q.id)),
    }),
  );
  return cai;
}
const Bt = ({ p, on, f }: { p: Pt; on: () => void; f: boolean }) => {
  const { f: fi } = acha(useApp(), p),
    i = useFoto(p, fi);
  return (
    <button type="button" className={f ? 'on' : ''} aria-pressed={f} style={cvar(p.c)} onClick={on}>
      <Rosto i={i} s={44} />
      <span>
        <b>{p.n}</b>
        <small>
          PV {p.pv} de {p.pvM}
          {fi && fi.con.length
            ? `, ${fi.con.length} ${fi.con.length > 1 ? 'condições' : 'condição'}`
            : ''}
        </small>
      </span>
    </button>
  );
};
export function Ataque({ id, fase }: { id?: string; fase?: number }) {
  const app = useApp(),
    { mesa: m, setMesa, close, toast } = app,
    vivos = m.pt.filter((p) => p.pv > 0),
    [de, setDe] = useState(id ?? vivos[0]?.id ?? ''),
    P = m.pt.find((q) => q.id === de),
    at = acha(app, P),
    f = at.f,
    l = f ? armas(f) : [],
    ini = (x: F | null) => {
      const z = x ? armas(x) : [];
      return (
        (z.find((q) => (fase === 1 ? q.p === 'pont' : fase === 2 ? q.p !== 'pont' : true)) ?? z[0])
          ?.k ?? 'mao'
      );
    };
  const outros = vivos.filter((q) => q.id !== de),
    rival = (z?: Pt) => {
      const o = vivos.filter((q) => q.id !== z?.id && !!q.cr !== !!z?.cr);
      return o.length === 1 ? [o[0].id] : [];
    };
  const [k, setK] = useState(() => ini(f)),
    [alvo, setAlvo] = useState<string[]>(() => rival(P)),
    [dt, setDt] = useState(7),
    [lg, setLg] = useState(false),
    [vt, setVt] = useState(0),
    [ex, setEx] = useState<Dd[]>([]),
    [us, setUs] = useState<string[]>([]),
    [pav, setPav] = useState(!!f?.pav),
    [r, setR] = useState<(Rol & { g: number }) | null>(null),
    [ar, setAr] = useState<string[]>([]),
    [aj, setAj] = useState(0),
    [aa, setAa] = useState<Ak | ''>('');
  if (!vivos.length || !P)
    return (
      <Mod t="Atacar" w={520}>
        <p>Ninguém de pé na cena. Ponha agentes e criaturas primeiro.</p>
      </Mod>
    );
  const arma = l.find((q) => q.k === k) ??
      l[0] ?? { k: 'mao', n: 'Ataque', p: 'luta', b: 0, rb: false, x: '' },
    pk = f ? arma.p : 'luta',
    A = m.pt.filter((q) => alvo.includes(q.id)),
    unico = A.length === 1 ? acha(app, A[0]).f : null,
    sit = doAlvo(unico, pk),
    hs =
      f?.t === 'a'
        ? (f as S).hab.filter(
            (h) =>
              h.uso?.d &&
              !h.uso.re &&
              !h.uso.mud &&
              (h.uso.ps?.includes(pk) || (!h.uso.ps && h.uso.at === perK(f, pk).a)),
          )
        : [],
    hu = hs.filter((h) => us.includes(h.id)),
    custo = hu.reduce((t, h) => t + (h.uso!.pd ?? 0), 0),
    D = dt + (lg ? 3 : 0),
    n = vt + sit.n,
    dx = [...sit.d, ...ex, ...hu.map((h) => h.uso!.d!)],
    dados: Dd[] = f
      ? [
          ...par(f, pk, n, aa || undefined),
          ...(f.t === 'c' && f.fas[f.fn]?.d ? [f.fas[f.fn].d as Dd] : []),
          ...dx,
        ]
      : [],
    na = f ? naoAge(f) : [],
    limpa = () => {
      setR(null);
      setAj(0);
      setAr([]);
    };
  const bruto = r ? Math.max(0, (r.cr ? duas(r) : arma.rb ? r.rb : r.ra) + arma.b + aj) : 0,
    leva = (q: Pt) => {
      const z = acha(app, q).f,
        rd = z?.t === 'c' ? z.rd : 0;
      return { rd, pa: z?.pa ?? 0, n: Math.max(0, bruto - rd - (ar.includes(q.id) ? 10 : 0)) };
    };
  const go = () => {
    if (!f) return;
    if (custo > f.pd) {
      toast(`Precisa de ${custo} PD`);
      return;
    }
    som('dado');
    const x = testa({ ...f, pav } as F, pk, D, n, dx, aa || undefined);
    setR({ ...x, g: Date.now() });
    setAj(0);
    setAr([]);
    if (custo) at.grava({ ...perde(f, 'pd', custo) });
    setUs([]);
  };
  const fim = (ja: boolean) => {
    const dn = A.map((q) => {
      const v = leva(q);
      return { id: uid(), a: q.id, n: v.n, ar: ar.includes(q.id), x: `${P.n}, ${arma.n}` };
    });
    if (r!.ok) setMesa((z) => ({ ...z, dn: [...z.dn, ...dn] }));
    setMesa((z) =>
      anota(
        { ...z, pt: z.pt.map((q) => (q.id === de ? { ...q, ok: true } : q)) },
        `${P.n} atacou ${A.map((q) => q.n).join(' e ') || 'alguém'} com ${arma.n}: ${r!.tot} contra ${D}, ${r!.cr ? 'crítico' : r!.ok ? 'acertou' : 'errou'}${r!.ok ? `, ${dn.map((q) => q.n).join(' e ')} de dano` : ''}.`,
      ),
    );
    if (r!.ok && ja) {
      const c = aplica(app, dn);
      toast(c.length ? `${c.join(' e ')} caiu` : 'Dano aplicado');
    } else toast(r!.ok ? 'Dano guardado para o fim da fase' : 'Anotado');
    close();
  };
  return (
    <Mod
      t={`${P.n} ataca`}
      w={680}
      foot={
        r ? (
          <>
            <button className="b" onClick={limpa}>
              Voltar
            </button>
            {r.ok && A.length > 0 ? (
              <>
                <button className="b" onClick={() => fim(true)}>
                  Aplicar já
                </button>
                <button className="b p gr" onClick={() => fim(false)}>
                  Aplicar no fim da fase
                </button>
              </>
            ) : (
              <button className="b p gr" onClick={() => fim(false)}>
                Pronto
              </button>
            )}
          </>
        ) : (
          <>
            <span className="fds">
              {dados.map((d, i) => (
                <Dado key={i} d={d} s={36} />
              ))}
              {pav && <Dado d={6} s={36} c="pv" v="!" />}
              {custo > 0 && <small>−{custo} PD</small>}
            </span>
            <button className="b p gr" disabled={!f} onClick={go}>
              Atacar
            </button>
          </>
        )
      }
    >
      <div className="grid gap-4" style={cvar(P.c)}>
        {r ? (
          <>
            <div className={`res ${r.cr ? 'cr' : r.fc ? 'fc' : r.ok ? 'ok' : 'no'}`}>
              <div className="girs">
                {r.d.map((d, i) => (
                  <span key={i} className={`gir ${r.an[i] ? 'an' : r.us[i] ? '' : 'fr'}`}>
                    <Dado d={d} v={r.v[i]} s={78} />
                    <small>d{d}</small>
                  </span>
                ))}
                {r.pav > 0 && (
                  <span className="gir pv">
                    <Dado d={6} v={r.pav} s={78} />
                  </span>
                )}
              </div>
              <p className="rt" role="status">
                <b>{r.cr ? 'Crítico' : r.fc ? 'Falha crítica' : r.ok ? 'Acertou' : 'Errou'}</b>
                <span>
                  {r.tot} contra {D}
                </span>
              </p>
            </div>
            {r.ok ? (
              <>
                <div className="lin ali">
                  <p className="flex-1">
                    {r.cr
                      ? `Os dois maiores somam ${duas(r)}`
                      : arma.rb
                        ? `Menor ${r.rb}`
                        : `Maior ${r.ra}`}
                    {arma.b ? `, mais ${arma.b} da arma` : ''}:{' '}
                    <b className="ca">{bruto} de dano</b>
                  </p>
                  <Ps l="Ajustar dano" v={aj} a={-30} b={30} on={setAj} />
                </div>
                {A.length ? (
                  A.map((q) => {
                    const v = leva(q);
                    return (
                      <div key={q.id} className="alv" style={cvar(q.c)}>
                        <p>
                          <b>{q.n}</b> perde <b className="ca">{v.n} PV</b> e fica com{' '}
                          {Math.max(0, q.pv - v.n)}
                          {v.rd ? `. RD ${v.rd} já descontada` : ''}.
                        </p>
                        {v.pa > 0 && (
                          <Tg
                            l="Gastar 1 de armadura"
                            x={`Tira 10 do dano. Tem ${v.pa}`}
                            v={ar.includes(q.id)}
                            on={(z) =>
                              setAr((y) => (z ? [...y, q.id] : y.filter((w) => w !== q.id)))
                            }
                          />
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="cta">
                    Você não escolheu alvo. Tire o dano na mão, ou volte e escolha.
                  </p>
                )}
                {/;|\. /.test(arma.x) && <p className="di">{arma.x}</p>}
              </>
            ) : (
              r.fc && (
                <p className="cta ru">
                  Falha crítica: role 1d8 na tabela, na ficha de quem atacou.
                </p>
              )
            )}
          </>
        ) : (
          <>
            {!id && (
              <div>
                <p className="lab">Quem ataca</p>
                <div className="opl ogf">
                  {vivos.map((q) => (
                    <Bt
                      key={q.id}
                      p={q}
                      f={q.id === de}
                      on={() => {
                        setDe(q.id);
                        setK(ini(acha(app, q).f));
                        setAlvo(rival(q));
                        setUs([]);
                        setPav(!!acha(app, q).f?.pav);
                        setAa('');
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
            {na.length > 0 && <p className="cta ru">{na.join(' e ')}: não age nesta rodada.</p>}
            {!f && (
              <p className="cta ru">
                {P.n} está na cena só com o nome. Ponha a ficha para rolar daqui.
              </p>
            )}
            {f && (
              <div>
                <p className="lab">Com o quê</p>
                <div className="opl folg arm">
                  {l.map((q) => (
                    <button
                      key={q.k}
                      type="button"
                      className={q.k === arma.k ? 'on' : ''}
                      aria-pressed={q.k === arma.k}
                      onClick={() => {
                        setK(q.k);
                        setAa('');
                      }}
                    >
                      <b>{q.n}</b>
                      <small>
                        {perK(f, q.p).n}, dano {q.rb ? 'menor' : 'maior'}
                        {q.b ? ` +${q.b}` : ''}
                      </small>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="lab">Em quem{A.length > 1 ? `: ${A.length} alvos` : ''}</p>
              {outros.length ? (
                <div className="opl ogf">
                  {outros.map((q) => (
                    <Bt
                      key={q.id}
                      p={q}
                      f={alvo.includes(q.id)}
                      on={() =>
                        setAlvo((x) =>
                          x.includes(q.id) ? x.filter((w) => w !== q.id) : [...x, q.id],
                        )
                      }
                    />
                  ))}
                </div>
              ) : (
                <p className="di">Não tem mais ninguém de pé na cena.</p>
              )}
            </div>
            {sit.x.length > 0 && <p className="cta">{sit.x.join('. ')}. Já está na conta.</p>}
            <div className="g2">
              <Ps l="Dificuldade" v={dt} a={1} b={40} on={setDt} />
              <Ps l="Passos a mais ou a menos" v={vt} a={-4} b={4} on={setVt} />
            </div>
            <Tg l="Está longe demais" x="Soma 3 na dificuldade" v={lg} on={setLg} />
            {hs.map((h) => (
              <Tg
                key={h.id}
                l={`${h.n}: somar d${h.uso!.d}`}
                x={h.uso!.pd ? `Custa ${h.uso!.pd} PD` : undefined}
                v={us.includes(h.id)}
                on={(v) => setUs((x) => (v ? [...x, h.id] : x.filter((q) => q !== h.id)))}
              />
            ))}
            <Tg l="Dado de Pavor" v={pav} on={setPav} />
            <details className="ops">
              <summary>Somar dado ou trocar o atributo</summary>
              <div className="grid gap-3 mt-2">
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
                      Tirar {ex.map((d) => `d${d}`).join(', ')}
                    </button>
                  )}
                </div>
                {f && (
                  <Esc
                    l="Atributo"
                    o={AT.map((q) => [q[0], q[1]] as const)}
                    v={aa || perK(f, pk).a}
                    on={(a: Ak) => setAa(a)}
                  />
                )}
              </div>
            </details>
          </>
        )}
      </div>
    </Mod>
  );
}
/** Dano que espera o fim da fase, e o que já aconteceu. */
export function Espera() {
  const app = useApp(),
    { mesa: m, setMesa, toast } = app;
  return m.dn.length ? (
    <div className="cta esp">
      <p>
        <b>Esperando o fim da fase</b>
      </p>
      {m.dn.map((q) => (
        <div key={q.id} className="lin nw">
          <p className="flex-1">
            <b>{m.pt.find((z) => z.id === q.a)?.n ?? 'Alguém'}</b> leva {q.n}
            {q.ar ? ', com armadura' : ''}. <small className="di">{q.x}</small>
          </p>
          <button
            className="lk"
            onClick={() => setMesa((z) => ({ ...z, dn: z.dn.filter((w) => w.id !== q.id) }))}
          >
            Cancelar
          </button>
        </div>
      ))}
      <button
        className="b s p"
        onClick={() => {
          const c = aplica(app, m.dn);
          toast(c.length ? `${c.join(' e ')} caiu` : 'Dano aplicado');
        }}
      >
        Aplicar agora
      </button>
    </div>
  ) : null;
}
export function Diario() {
  const { mesa: m, setMesa } = useApp();
  return m.log.length ? (
    <details className="ops">
      <summary>O que já aconteceu ({m.log.length})</summary>
      <div className="grid gap-1 mt-2">
        {m.log.map((q, i) => (
          <p key={i} className="di">
            {q}
          </p>
        ))}
        <button className="lk jsf" onClick={() => setMesa((z) => ({ ...z, log: [] }))}>
          Limpar
        </button>
      </div>
    </details>
  ) : null;
}
