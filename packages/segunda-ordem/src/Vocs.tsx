/* Vocação e ocupação: do livro, homebrew e as da pessoa. A ficha recomenda, e quem decide os números é a pessoa. */
import { useState } from 'react';
import { nmP, pat, type Nat } from './base';
import { FON, type Fo } from './dados-dossie';
import {
  caraO,
  caraV,
  gravaVo,
  habsV,
  meuvo,
  ocks,
  useVo,
  vocD,
  vocsT,
  type Mo,
  type Mv,
} from './dados-meuvo';
import { orca } from './auto';
import { nomeOcup, poeOcup, poeVoc, treina } from './guia';
import { Oficina } from './Oficina';
import { JEITO } from './simbolos';
import { Ih, Placa } from './Simb';
import { PAR, GEMEA } from './dados-casa';
import { HIG } from './dados-higan';
import { OCUP, OCV } from './base';
import { lnF, medi, type S } from './tipos';
import { Busca, Dado, Fd, IB, Ln, Ric, Seg, Tg, Tx, cvar, hit, useApp } from './ui';
const NT: Record<Nat, string> = { f: 'física', e: 'emocional', q: 'equilibrada', l: 'livre' },
  nome = (n0: string, tem: (q: string) => boolean) => {
    const n = n0.replace(/ do meu jeito( \d+)?$/, '');
    let k = `${n} do meu jeito`.slice(0, 40),
      i = 2;
    while (tem(k)) k = `${n} do meu jeito ${i++}`.slice(0, 40);
    return k;
  };
/** Perícias que a vocação e a ocupação recomendam. */
export const recP = (s: S): string[] => {
  const v = vocD(s.voc),
    o = ocks().find((q) => q.n === s.ocup);
  return [...new Set([...(v?.per ?? []), ...(o?.per ?? []), ...(o?.apt.length ? ['apt'] : [])])];
};
const Rec = ({ s, l, apt = '' }: { s: S; l: string[]; apt?: string }) => {
  const { upS, toast } = useApp();
  return l.length ? (
    <button
      type="button"
      className="b s"
      onClick={() => {
        upS('recomendadas', (y) => treina(y, l, apt));
        const r = orca(treina(s, l, apt));
        toast(r && r.u > r.b ? `Em d6. Passou ${r.u - r.b} do limite` : 'Recomendadas em d6');
      }}
    >
      Pôr essas perícias em d6
    </button>
  ) : null;
};
const lista = (s: S, l: string[], a: string[]) =>
  [
    ...l.filter((k) => k !== 'apt').map((k) => nmP(k, lnF(s))),
    ...a.map((z) => `Aptidão (${z})`),
  ].join(', ');
export function Vocs({ fo }: { fo?: string }) {
  const { f, upS, open } = useApp(),
    s = f as S,
    mv = useVo(),
    md = medi(s),
    [q, setQ] = useState(''),
    [g, setG] = useState<Fo | ''>(s.modo === 'higan' ? 'h' : s.modo === 'vigilia' ? 'w' : ''),
    hig = s.modo === 'higan' || s.cj === 'Higan',
    [vh, setVh] = useState(hig || HIG.some((z) => z.n === s.voc)),
    [j, setJ] = useState(''),
    [ab, setAb] = useState(s.voc),
    p = pat(s.nv),
    T = vocsT().filter(
      (z) =>
        (z.fo !== 'h' || vh) &&
        (!GEMEA[z.n] || z.n === s.voc) &&
        (g ? z.fo === g || (g === 'w' && z.fo === 'v') : true) &&
        (!j || caraV(z.n).je === j) &&
        hit(
          q,
          z.n,
          z.r,
          caraV(z.n).ef,
          ...z.h.map((h) => `${h.n} ${h.x}`),
          lista(s, z.per ?? [], []),
        ),
    ),
    ord = Object.keys(JEITO).sort((a, b) => Number(b === fo) - Number(a === fo)),
    usa = (n: string) => upS('vocação', (y) => poeVoc(y, n)),
    copia = (z: Mv) => {
      const { fo: _f, ...b } = structuredClone(z) as Mv & { fo?: Fo },
        c = caraV(z.n);
      void _f;
      if (!s.liv && PAR[z.n]) b.h.push(structuredClone(PAR[z.n]));
      open(
        <Oficina
          a0="v"
          novo
          iniV={{
            ...structuredClone(b),
            ic: c.ic,
            cor: c.cor,
            je: c.je,
            n: nome(z.n, (k) => meuvo().v.some((w) => w.n === k)),
          }}
          usaV={usa}
        />,
      );
    };
  return (
    <div className="grid gap-3 vcs">
      <div className="pbq">
        <Busca v={q} on={setQ} p="Achar: cura, fechadura, Pontaria" />
        <button
          type="button"
          className="b s p"
          onClick={() => open(<Oficina a0="v" novo usaV={usa} />)}
        >
          <Ln n="lapis" s={17} />
          Criar a minha
        </button>
      </div>
      <div className="jts">
        {[['', ['Todas', '#8b909c', '']] as const, ...Object.entries(JEITO)].map(
          ([k, [n, c, ic]]) => (
            <button
              key={k}
              type="button"
              className={j === k ? 'on' : ''}
              aria-pressed={j === k}
              style={cvar(c)}
              onClick={() => setJ(k)}
            >
              {ic && <Placa k={ic} c={c} s={24} />}
              {n}
            </button>
          ),
        )}
      </div>
      <Seg
        o={
          [
            ['', 'Todas as fontes'],
            ['k', 'Krampus'],
            ['w', 'Vigília'],
            ['d', 'Homebrew'],
            ['o', 'Oneshots'],
            ['f', 'Docs de fãs'],
            ...(vh ? [['h', 'Higan e Japão'] as const] : []),
            ...(mv.v.length ? [['m', 'Minhas'] as const] : []),
          ] as [Fo | '', string][]
        }
        v={g}
        on={setG}
      />
      {!hig && (
        <button
          type="button"
          className="lk jsf"
          onClick={() => {
            setVh(!vh);
            setG(vh ? '' : 'h');
          }}
        >
          {vh ? 'Esconder as da campanha Higan' : 'Mostrar as da campanha Higan'}
        </button>
      )}
      {!T.length && <p className="vaz">Nenhuma assim.</p>}
      {ord.map((k) => {
        const l = T.filter((z) => caraV(z.n).je === k).sort(
            (a, b) =>
              (md ? Number(/[vw]/.test(b.fo)) - Number(/[vw]/.test(a.fo)) : 0) ||
              Number(b.fo === 'w') - Number(a.fo === 'w'),
          ),
          [n, c] = JEITO[k];
        return l.length ? (
          <section key={k} className="grid gap-2" style={cvar(c)}>
            <h4 className="vch">
              {n}
              {k === fo && <small>combina com o que você marcou</small>}
            </h4>
            <div className="vcl">
              {l.map((z) => {
                const on = s.voc === z.n,
                  o = ab === z.n,
                  C = caraV(z.n),
                  hs = o ? habsV(z.n, p, s.liv) : [];
                return (
                  <article
                    key={z.fo + z.n}
                    style={cvar(C.cor)}
                    className={`${on ? 'on' : ''}${o ? ' ab' : ''}`}
                  >
                    <button
                      type="button"
                      className="vct"
                      aria-expanded={o}
                      onClick={() => setAb(o ? '' : z.n)}
                    >
                      <Placa k={C.ic} c={C.cor} />
                      <span>
                        <b>{z.n}</b>
                        <small>{C.ef || z.r}</small>
                        <i>
                          {FON[z.fo]}
                          {on ? ', escolhida' : ''}
                        </i>
                      </span>
                    </button>
                    {o && (
                      <div className="grid gap-2">
                        {C.ef && C.ef !== z.r && <p className="di">{z.r}.</p>}
                        {Object.keys(GEMEA).some((k) => GEMEA[k] === z.n) && (
                          <p className="di">
                            Também aparece como{' '}
                            {Object.keys(GEMEA)
                              .filter((k) => GEMEA[k] === z.n)
                              .join(' e ')}
                            .
                          </p>
                        )}
                        <div className="ric vhb">
                          {hs.map((h, i) => (
                            <div key={i}>
                              <Ih n={h.n} s={26} />
                              <b>{h.n}</b>
                              <small className="tpp">
                                {h.t === 'Passiva' || (!h.t && !h.uso?.pd && !/gaste/i.test(h.x))
                                  ? 'Passiva'
                                  : 'Ativa'}
                                {/criada/.test(h.de) ? ', criada para esta ficha' : ''}
                              </small>
                              <Ric t={h.x} />
                              {h.ap && <Ric t={`*Aprimorada.* ${h.ap}`} />}
                            </div>
                          ))}
                        </div>
                        {!!z.per?.length && (
                          <p className="di">
                            Perícias que combinam:{' '}
                            {lista(s, z.per, z.per.includes('apt') ? [z.apt || 'à escolha'] : [])}.
                          </p>
                        )}
                        <div className="lin">
                          <button
                            type="button"
                            className={`b s${on ? ' sel' : ' p'}`}
                            aria-pressed={on}
                            onClick={() => usa(on ? '' : z.n)}
                          >
                            {on ? 'Tirar' : 'Escolher'}
                          </button>
                          <button type="button" className="b s" onClick={() => copia(z)}>
                            Copiar e mudar
                          </button>
                          <Rec s={s} l={z.per ?? []} apt={z.apt} />
                          {z.fo === 'm' && (
                            <>
                              <button
                                type="button"
                                className="b s"
                                onClick={() => open(<Oficina a0="v" />)}
                              >
                                Mudar esta
                              </button>
                              <IB
                                n="x"
                                s={16}
                                t={`Apagar ${z.n}`}
                                on={() =>
                                  gravaVo({ ...meuvo(), v: meuvo().v.filter((w) => w.n !== z.n) })
                                }
                              />
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ) : null;
      })}
    </div>
  );
}
export function Ocups({ fo }: { fo?: string }) {
  const { f, upS, open } = useApp(),
    s = f as S,
    mv = useVo(),
    kr = s.modo === 'krampus',
    [ab, setAb] = useState(s.ocup),
    l: (Mo & { m?: boolean })[] = [
      ...mv.o.map((q) => ({ ...q, m: true })),
      ...ocks()
        .filter((q) => !mv.o.some((z) => z.n === q.n))
        .sort((a, b) => Number(caraO(b.n).je === fo) - Number(caraO(a.n).je === fo)),
    ],
    usa = (n: string) => upS('ocupação', (y) => nomeOcup(y, n)),
    copia = (z: Mo) => {
      const c = caraO(z.n);
      open(
        <Oficina
          a0="o"
          novo
          iniO={{
            n: nome(z.n, (k) => meuvo().o.some((w) => w.n === k)),
            r: z.r,
            at: [...z.at],
            per: [...z.per],
            apt: [...z.apt],
            pv: z.pv,
            pd: z.pd,
            nat: z.nat,
            it: z.it ?? '',
            ic: c.ic,
            cor: c.cor,
          }}
          usaO={usa}
        />,
      );
    };
  return (
    <div className="grid gap-3 vcs">
      <button
        type="button"
        className="b s p jsf"
        onClick={() => open(<Oficina a0="o" novo usaO={usa} />)}
      >
        <Ln n="lapis" s={17} />
        Criar a minha
      </button>
      <div className="vcl">
        {l.map((z) => {
          const on = s.ocup === z.n,
            o = ab === z.n,
            C = caraO(z.n),
            P = [...z.per, ...(z.apt.length ? ['apt'] : [])];
          return (
            <article key={z.n} style={cvar(C.cor)} className={`${on ? 'on' : ''}${o ? ' ab' : ''}`}>
              <button
                type="button"
                className="vct"
                aria-expanded={o}
                onClick={() => setAb(o ? '' : z.n)}
              >
                <Placa k={C.ic} c={C.cor} />
                <span>
                  <b>{z.n}</b>
                  <small>{z.r}</small>
                  <i>
                    {z.m ? 'Minha' : 'Oficial, Krampus'}
                    {on ? ', escolhida' : ''}
                  </i>
                </span>
              </button>
              {o && (
                <div className="grid gap-2">
                  <p className="di">Perícias que combinam: {lista(s, z.per, z.apt)}.</p>
                  <span className="ock">
                    {z.at.map((d, i) => (
                      <Dado key={i} d={d} s={28} />
                    ))}
                    <small>
                      Sugestão do livro. PV {z.pv}, PD {z.pd}, natureza {NT[z.nat]}
                    </small>
                  </span>
                  <div className="lin">
                    <button
                      type="button"
                      className={`b s${on ? ' sel' : ' p'}`}
                      aria-pressed={on}
                      onClick={() => usa(on ? '' : z.n)}
                    >
                      {on ? 'Tirar' : 'Escolher'}
                    </button>
                    <button type="button" className="b s" onClick={() => copia(z)}>
                      Copiar e mudar
                    </button>
                    <Rec s={s} l={P} apt={z.apt[0]} />
                    {kr && (
                      <button
                        type="button"
                        className="b s"
                        onClick={() => upS('números da ocupação', (y) => poeOcup(y, z.n))}
                      >
                        Usar todos os números dela
                      </button>
                    )}
                    {z.m && (
                      <IB
                        n="x"
                        s={16}
                        t={`Apagar ${z.n}`}
                        on={() => gravaVo({ ...meuvo(), o: meuvo().o.filter((w) => w.n !== z.n) })}
                      />
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
/** A vocação faz o papel das duas. Igual ao livro, ela dá uma habilidade só, e a ocupação volta. */
export function Talento({ fo, txt }: { fo?: string; txt?: boolean }) {
  const { f, up, upS } = useApp(),
    s = f as S,
    [a, setA] = useState<'v' | 'o'>('v'),
    oc = medi(s) ? OCV : OCUP,
    M = (o: Partial<S>) => up('campo id', (x) => ({ ...x, ...o }) as S),
    Cx = ({ k, t, x, n }: { k: 'v' | 'o'; t: string; x: string; n: string }) => {
      const c = n ? (k === 'v' ? caraV(n) : caraO(n)) : null;
      return (
        <button
          type="button"
          className={a === k ? 'on' : ''}
          aria-pressed={a === k}
          style={c ? cvar(c.cor) : undefined}
          onClick={() => setA(k)}
        >
          {c && <Placa k={c.ic} c={c.cor} s={48} />}
          <span>
            <small>{t}</small>
            <b>{n || 'Escolher'}</b>
            <i>{x}</i>
          </span>
        </button>
      );
    },
    liv = s.modo === 'krampus' && (
      <Tg
        l="Igual ao livro do Krampus"
        x="A vocação dá uma habilidade só, e a ocupação volta, com os números dela"
        v={!!s.liv}
        on={(v) => {
          setA('v');
          upS('regra da vocação', (z) => {
            const y: S = { ...z, liv: v };
            if (!v) delete y.liv;
            return z.voc ? poeVoc(y, z.voc) : y;
          });
        }}
      />
    );
  if (s.liv && s.modo === 'krampus')
    return (
      <div className="grid gap-4">
        {liv}
        <div className="tls">
          {Cx({ k: 'v', t: 'Vocação', n: s.voc, x: 'O talento. Dá uma habilidade.' })}
          {Cx({
            k: 'o',
            t: 'Ocupação',
            n: s.ocup,
            x: 'O trabalho. Recomenda perícias e tem os números do livro.',
          })}
        </div>
        {a === 'v' ? <Vocs fo={fo} /> : <Ocups fo={fo} />}
      </div>
    );
  return (
    <div className="grid gap-4">
      <p className="di">
        A vocação dá <b className="ca">uma ativa e uma passiva</b>, e recomenda perícias. Os pontos
        você põe onde quiser.
      </p>
      <Vocs fo={fo} />
      {txt && (
        <div className="cx">
          <Fd l="Trabalho, se quiser escrever">
            <Tx
              v={s.ocup}
              on={(ocup) => M({ ocup })}
              placeholder="Enfermeira, pescador"
              maxLength={40}
            />
          </Fd>
          <details className="ops">
            <summary>Sugestões</summary>
            <div className="lin mt-2">
              {oc.map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`ch${s.ocup === q ? ' on' : ''}`}
                  onClick={() => M({ ocup: s.ocup === q ? '' : q })}
                >
                  {q}
                </button>
              ))}
            </div>
          </details>
          <Fd l="Ou só escreva o nome de uma vocação">
            <Tx v={s.voc} on={(voc) => M({ voc })} maxLength={40} />
          </Fd>
        </div>
      )}
      {liv}
    </div>
  );
}
