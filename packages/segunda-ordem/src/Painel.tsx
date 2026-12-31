/* O resumo da sessão, os relógios e o que os jogadores já sabem. */
import { useState } from 'react';
import { misDa } from './mis';
import { uid } from './tipos';
import { Fd, IB, Ln, Mod, Pn, Ps, Ric, Tx, useApp } from './ui';
/** Faixa que fica em cima de todas as abas do mestre. */
export function Painel({ ir }: { ir: (a: string) => void }) {
  const { mesa: m } = useApp(),
    li = m.lo.flatMap((l) => l.li),
    ac = li.filter((q) => q.e).length + m.sol.filter((q) => q.ok).length,
    tt = li.length + m.sol.length,
    viv = m.pt.filter((p) => p.pv > 0).length,
    df = m.df.filter((q) => !q.ok).length,
    q = misDa(m);
  const C = ({ a, n, v, x }: { a: string; n: string; v: string; x?: string }) => (
    <button type="button" onClick={() => ir(a)}>
      <small>{n}</small>
      <b>{v}</b>
      {x && <small>{x}</small>}
    </button>
  );
  return (
    <div className="pnl">
      <C
        a="cena"
        n="Cena"
        v={m.pt.length ? `Rodada ${m.rod}` : 'Vazia'}
        x={m.pt.length ? `${viv} de pé` : 'Pôr gente'}
      />
      <C
        a="pista"
        n="Pistas"
        v={tt ? `${ac} de ${tt}` : 'Nenhuma'}
        x={tt ? 'achadas' : 'Escrever'}
      />
      <C a="aces" n="Desafios" v={String(df)} x="em aberto" />
      <C
        a="mis"
        n="Missão"
        v={q ? (q.a[m.ato]?.[0] ?? q.n) : 'Nenhuma'}
        x={q ? `${m.ato + 1} de ${q.a.length}` : 'Escolher'}
      />
    </div>
  );
}
/** Relógios: contam o que está chegando perto. */
export function Relogios() {
  const { mesa: m, setMesa } = useApp(),
    [n, setN] = useState(''),
    [t, setT] = useState(6),
    M = (id: string, v: number) =>
      setMesa((x) => ({
        ...x,
        rel: x.rel.map((q) => (q.id === id ? { ...q, v: Math.max(0, Math.min(q.m, v)) } : q)),
      }));
  return (
    <Pn t="Relógios" v={3}>
      <div className="grid gap-4">
        <p className="di">
          Para o que chega aos poucos: a criatura acorda, a polícia aparece, a maré sobe. Encheu,
          aconteceu.
        </p>
        {m.rel.length > 0 && (
          <div className="rls">
            {m.rel.map((q) => {
              const R = 34,
                c = 40,
                fat = (i: number) => {
                  const a = (i / q.m) * 6.2832 - 1.5708,
                    b = ((i + 1) / q.m) * 6.2832 - 1.5708;
                  return `M${c} ${c}L${(c + Math.cos(a) * R).toFixed(1)} ${(c + Math.sin(a) * R).toFixed(1)}A${R} ${R} 0 ${q.m < 2 ? 1 : 0} 1 ${(c + Math.cos(b) * R).toFixed(1)} ${(c + Math.sin(b) * R).toFixed(1)}Z`;
                };
              return (
                <article key={q.id} className={q.v >= q.m ? 'ch' : ''}>
                  <button
                    type="button"
                    className="rlg"
                    aria-label={`Avançar ${q.n}`}
                    onClick={() => M(q.id, q.v + 1)}
                  >
                    <svg viewBox="0 0 80 80" width="84" height="84">
                      {Array.from({ length: q.m }, (_, i) => (
                        <path
                          key={i}
                          d={fat(i)}
                          fill={i < q.v ? 'var(--c)' : '#0008'}
                          stroke="var(--cx)"
                          strokeWidth="1.6"
                        />
                      ))}
                    </svg>
                  </button>
                  <div>
                    <b>{q.n}</b>
                    <small>{q.v >= q.m ? 'Encheu. Acontece agora.' : `${q.v} de ${q.m}`}</small>
                    <span className="lin">
                      <button
                        className="b s"
                        disabled={!q.v}
                        aria-label={`Voltar ${q.n}`}
                        onClick={() => M(q.id, q.v - 1)}
                      >
                        −
                      </button>
                      <button
                        className="b s"
                        disabled={q.v >= q.m}
                        aria-label={`Mais um em ${q.n}`}
                        onClick={() => M(q.id, q.v + 1)}
                      >
                        +
                      </button>
                      <IB
                        n="x"
                        s={16}
                        t={`Tirar ${q.n}`}
                        on={() =>
                          setMesa((x) => ({ ...x, rel: x.rel.filter((z) => z.id !== q.id) }))
                        }
                      />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <div className="lin nw ali rln">
          <Fd l="Novo relógio" c="flex-1">
            <Tx v={n} on={setN} placeholder="A criatura acorda" maxLength={60} />
          </Fd>
          <Ps l="Partes" v={t} a={2} b={12} on={setT} />
          <button
            className="b p"
            disabled={!n.trim()}
            onClick={() => {
              setMesa((x) => ({ ...x, rel: [...x.rel, { id: uid(), n: n.trim(), v: 0, m: t }] }));
              setN('');
            }}
          >
            Criar
          </button>
        </div>
      </div>
    </Pn>
  );
}
/** Texto grande, para virar a tela para os jogadores. */
export const Mostra = ({ t, x }: { t: string; x: string }) => (
  <Mod t={t || 'Pista'} w={900}>
    <div className="mos ric">
      <Ric t={x} />
    </div>
  </Mod>
);
/** Pistas que não moram em lugar nenhum: bilhete, sonho, telefonema. */
export function Soltas() {
  const { mesa: m, setMesa, open } = useApp(),
    M = (id: string, o: Partial<(typeof m.sol)[0]>) =>
      setMesa((x) => ({ ...x, sol: x.sol.map((q) => (q.id === id ? { ...q, ...o } : q)) }));
  return (
    <Pn
      t="Pistas soltas"
      v={2}
      end={
        <button
          className="b s p"
          onClick={() =>
            setMesa((x) => ({ ...x, sol: [...x.sol, { id: uid(), n: '', x: '', ok: false }] }))
          }
        >
          Nova
        </button>
      }
    >
      <p className="di mb-2">
        Bilhete, sonho, telefonema, fofoca. Entregue quando quiser, sem teste.
      </p>
      {m.sol.length ? (
        <div className="sls">
          {m.sol.map((q) => (
            <article key={q.id} className={q.ok ? 'ok' : ''}>
              <Tx
                aria-label="Título da pista"
                placeholder="Bilhete no bolso"
                v={q.n}
                on={(n) => M(q.id, { n })}
                maxLength={80}
              />
              <Tx
                area
                rows={3}
                aria-label="Texto da pista"
                placeholder="O que está escrito, ou o que a pessoa ouviu"
                v={q.x}
                on={(x) => M(q.id, { x })}
              />
              <div className="lin">
                <button
                  className={`b s${q.ok ? ' sel' : ''}`}
                  aria-pressed={q.ok}
                  onClick={() => M(q.id, { ok: !q.ok })}
                >
                  {q.ok ? 'Já entreguei' : 'Entregar'}
                </button>
                <button
                  className="b s"
                  disabled={!q.x.trim()}
                  onClick={() => {
                    M(q.id, { ok: true });
                    open(<Mostra t={q.n} x={q.x} />);
                  }}
                >
                  <Ln n="olho" s={18} />
                  Mostrar
                </button>
                <IB
                  n="x"
                  s={16}
                  t="Tirar pista"
                  on={() => setMesa((x) => ({ ...x, sol: x.sol.filter((z) => z.id !== q.id) }))}
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="vaz">Nenhuma ainda.</p>
      )}
    </Pn>
  );
}
/** Só o que a mesa já descobriu, para recapitular. */
export function Sabem() {
  const { mesa: m, open, toast } = useApp(),
    l: [string, string[]][] = [
      ...m.lo.map((q): [string, string[]] => [
        q.n || 'Sem nome',
        [
          ...q.li.filter((z) => z.e).map((z) => z.x),
          ...q.fe.filter((z) => z.e).map((z) => z.x),
          ...(q.ok && q.fim ? [q.fim] : []),
        ],
      ]),
      ...m.sol.filter((q) => q.ok).map((q): [string, string[]] => [q.n || 'Pista', [q.x]]),
    ].filter((q) => q[1].some(Boolean)) as [string, string[]][],
    txt = l.map(([n, x]) => `*${n}*\n${x.map((z) => `- ${z}`).join('\n')}`).join('\n\n');
  if (!l.length) return null;
  return (
    <Pn
      t="O que eles já sabem"
      v={1}
      end={
        <>
          <button
            className="b s"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(txt);
                toast('Copiado');
              } catch {
                toast('O navegador não deixou copiar');
              }
            }}
          >
            Copiar
          </button>
          <button
            className="b s p"
            onClick={() => open(<Mostra t="O que vocês já sabem" x={txt} />)}
          >
            Mostrar
          </button>
        </>
      }
    >
      <div className="sab">
        {l.map(([n, x], i) => (
          <div key={i}>
            <h3>{n}</h3>
            <div className="ric">
              {x.map((z, j) => (
                <Ric key={j} t={`- ${z}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Pn>
  );
}
