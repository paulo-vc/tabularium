/* Escrever a própria missão. */
import { useState, type ReactNode } from 'react';
import { PER } from './base';
import { MIS, type Mis } from './prontos';
import { corU, type C } from './tipos';
import { Rosto } from './Rosto';
import { TODAS } from './Ferram';
import { gravaM, ideia, lerMis, novaM, type MisP } from './mis';
import { pick } from './arq';
import { Busca, Fd, IB, Mod, Ps, Seg, Tx, cvar, hit, useApp } from './ui';
const CORS = [
  '#b83417',
  '#c89250',
  '#dba545',
  '#3fa35a',
  '#1fb8a6',
  '#4379c6',
  '#7b4bb0',
  '#a9a693',
];
/** Como começar: em branco, com uma ideia, copiando uma pronta ou de um arquivo. */
export function NovaMis() {
  const { open, toast } = useApp(),
    vai = (m: MisP) => open(<EditaMis m0={m} />);
  return (
    <Mod t="Nova missão" w={760}>
      <div className="grid gap-5">
        <div className="opl folg">
          <button type="button" onClick={() => vai(novaM())}>
            <b>Em branco</b>
            <small>Você escreve tudo.</small>
          </button>
          <button type="button" onClick={() => vai(ideia())}>
            <b>Sortear uma ideia</b>
            <small>Vem com três cenas, três lugares e dois finais. Você muda o que quiser.</small>
          </button>
          <button
            type="button"
            onClick={async () => {
              const f = await pick('.json');
              if (!f) return;
              let m: MisP | null = null;
              try {
                const o = JSON.parse(await f.text());
                m = lerMis(o.missao ?? o);
              } catch {
                /**/
              }
              if (m) {
                vai({ ...m, id: novaM().id });
              } else toast('Esse arquivo não é de missão');
            }}
          >
            <b>Abrir arquivo</b>
            <small>Uma missão que alguém te mandou.</small>
          </button>
        </div>
        <div className="grid gap-2">
          <h3>Copiar uma pronta</h3>
          <div className="opl">
            {MIS.map((q) => (
              <button
                key={q.n}
                type="button"
                style={cvar(q.c)}
                onClick={() => vai(novaM({ ...q, n: `${q.n}, minha versão` }))}
              >
                <b>{q.n}</b>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Mod>
  );
}
const troca = <T,>(l: T[], i: number, v: T) => l.map((q, j) => (j === i ? v : q)),
  tira = <T,>(l: T[], i: number) => l.filter((_, j) => j !== i),
  sobe = <T,>(l: T[], i: number) => {
    const z = [...l];
    [z[i - 1], z[i]] = [z[i], z[i - 1]];
    return z;
  };
function Bl({
  t,
  i,
  on,
  up,
  children,
}: {
  t: string;
  i: number;
  on: () => void;
  up?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="mib">
      <header>
        <b>{t}</b>
        {i > 0 && up && <IB n="sobe" s={17} t={`Subir ${t}`} on={up} />}
        <IB n="x" s={17} t={`Tirar ${t}`} on={on} />
      </header>
      {children}
    </section>
  );
}
function EscCri({ v, on }: { v: string[]; on: (l: string[]) => void }) {
  const { lista } = useApp(),
    [ab, setAb] = useState(false),
    [q, setQ] = useState(''),
    l: C[] = [...lista().flatMap((z) => (z.f.t === 'c' ? [z.f] : [])), ...TODAS];
  return (
    <div className="grid gap-2">
      <p className="lab">Criaturas desta cena</p>
      <div className="lin ali">
        {v.map((n, i) => (
          <button
            key={i}
            type="button"
            className="ch on"
            aria-label={`Tirar ${n}`}
            onClick={() => on(tira(v, i))}
          >
            {n} ×
          </button>
        ))}
        <button type="button" className="b s" onClick={() => setAb(!ab)}>
          {ab ? 'Fechar lista' : 'Somar criatura'}
        </button>
      </div>
      {ab && (
        <div className="grid gap-2">
          <Busca v={q} on={setQ} />
          <div className="opl ogf mil">
            {l
              .filter((c) => c.nome && hit(q, c.nome, c.ele))
              .map((c, i) => (
                <button
                  key={i}
                  type="button"
                  style={cvar(corU(c))}
                  onClick={() => on([...v, c.nome].slice(0, 12))}
                >
                  <Rosto i={c.img} s={40} />
                  <span>
                    <b>{c.nome}</b>
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
export function EditaMis({ m0, fim }: { m0: MisP; fim?: () => void }) {
  const { close, toast } = useApp(),
    [m, setM] = useState(m0),
    [a, setA] = useState<'g' | 'c' | 'l' | 'f'>('g'),
    M = (o: Partial<MisP>) => setM((x) => ({ ...x, ...o })),
    A = (i: number, o: Mis['a'][0]) => M({ a: troca(m.a, i, o) }),
    L = (i: number, o: Mis['l'][0]) => M({ l: troca(m.l, i, o) });
  return (
    <Mod
      t={m.n || 'Nova missão'}
      w={900}
      foot={
        <>
          <button className="b" onClick={close}>
            Cancelar
          </button>
          <button
            className="b p gr"
            disabled={!m.n.trim()}
            onClick={() => {
              toast(gravaM(m) ? 'Missão guardada' : 'Sem espaço no aparelho para guardar');
              close();
              fim?.();
            }}
          >
            Guardar missão
          </button>
        </>
      }
    >
      <div className="grid gap-5" style={cvar(m.c)}>
        <Seg
          o={
            [
              ['g', 'Geral'],
              ['c', `Cenas, ${m.a.length}`],
              ['l', `Lugares e pistas, ${m.l.length}`],
              ['f', `Finais, ${m.f.length}`],
            ] as const
          }
          v={a}
          on={setA}
        />
        {a === 'g' && (
          <div className="grid gap-4">
            <Fd l="Nome da missão">
              <Tx
                className="gde"
                v={m.n}
                maxLength={80}
                placeholder="O caso da casa azul"
                on={(n) => M({ n })}
              />
            </Fd>
            <div>
              <p className="lab">Cor</p>
              <div className="lin">
                {CORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`mco${m.c === c ? ' on' : ''}`}
                    style={{ background: c }}
                    aria-label={`Cor ${c}`}
                    aria-pressed={m.c === c}
                    onClick={() => M({ c })}
                  />
                ))}
              </div>
            </div>
            <Fd l="Como começa, para ler aos jogadores">
              <Tx area rows={3} v={m.x} maxLength={900} on={(x) => M({ x })} />
            </Fd>
            <Fd l="Objetivo">
              <Tx area rows={2} v={m.o} maxLength={600} on={(o) => M({ o })} />
            </Fd>
            <Fd l="O que aconteceu de verdade, só para você">
              <Tx area rows={5} v={m.v} maxLength={6000} on={(v) => M({ v })} />
            </Fd>
          </div>
        )}
        {a === 'c' && (
          <div className="grid gap-4">
            {m.a.map((q, i) => (
              <Bl
                key={i}
                t={`Cena ${i + 1}`}
                i={i}
                up={() => M({ a: sobe(m.a, i) })}
                on={() => M({ a: m.a.length > 1 ? tira(m.a, i) : [['', '', '']] })}
              >
                <Fd l="Nome">
                  <Tx v={q[0]} maxLength={80} on={(v) => A(i, [v, q[1], q[2], q[3]])} />
                </Fd>
                <Fd l="O que acontece">
                  <Tx
                    area
                    rows={4}
                    v={q[1]}
                    maxLength={2000}
                    on={(v) => A(i, [q[0], v, q[2], q[3]])}
                  />
                </Fd>
                <Fd l={i < m.a.length - 1 ? 'Quando passa para a próxima' : 'Quando acaba'}>
                  <Tx v={q[2]} maxLength={400} on={(v) => A(i, [q[0], q[1], v, q[3]])} />
                </Fd>
                <EscCri v={q[3] ?? []} on={(c) => A(i, [q[0], q[1], q[2], c])} />
              </Bl>
            ))}
            {m.a.length < 10 && (
              <div>
                <button
                  type="button"
                  className="b p"
                  onClick={() => M({ a: [...m.a, ['', '', '']] })}
                >
                  Nova cena
                </button>
              </div>
            )}
          </div>
        )}
        {a === 'l' && (
          <div className="grid gap-4">
            <p className="di">
              Cada lugar vira um ponto de interesse na aba Pistas, com tudo escondido.
            </p>
            {m.l.map((q, i) => (
              <Bl
                key={i}
                t={q[0] || `Lugar ${i + 1}`}
                i={i}
                up={() => M({ l: sobe(m.l, i) })}
                on={() => M({ l: tira(m.l, i) })}
              >
                <Fd l="Nome do lugar">
                  <Tx
                    v={q[0]}
                    maxLength={100}
                    on={(v) => L(i, [v, q[1], q[2], q[3], q[4], q[5]])}
                  />
                </Fd>
                <Fd l="O que se vê ao chegar">
                  <Tx
                    area
                    rows={2}
                    v={q[1]}
                    maxLength={900}
                    on={(v) => L(i, [q[0], v, q[2], q[3], q[4], q[5]])}
                  />
                </Fd>
                <div className="grid gap-3">
                  <p className="lab">Pistas</p>
                  {q[2].map((p, j) => {
                    const P = (o: [string, number, string, string?]) =>
                      L(i, [q[0], q[1], troca(q[2], j, o), q[3], q[4], q[5]]);
                    return (
                      <div key={j} className="mip">
                        <div className="lin ali">
                          <Fd l="Perícia">
                            <select
                              value={p[0]}
                              onChange={(e) => P([e.target.value, p[1], p[2], p[3]])}
                            >
                              {[...PER]
                                .sort((x, y) => x[1].localeCompare(y[1], 'pt'))
                                .map((z) => (
                                  <option key={z[0]} value={z[0]}>
                                    {z[1]}
                                  </option>
                                ))}
                            </select>
                          </Fd>
                          <Ps
                            l="Dificuldade"
                            v={p[1]}
                            a={0}
                            b={20}
                            on={(v) => P([p[0], v, p[2], p[3]])}
                          />
                          <IB
                            n="x"
                            s={16}
                            t="Tirar pista"
                            on={() => L(i, [q[0], q[1], tira(q[2], j), q[3], q[4], q[5]])}
                          />
                        </div>
                        <Tx
                          area
                          rows={2}
                          aria-label="O que revela"
                          placeholder="O que a pessoa descobre"
                          v={p[2]}
                          maxLength={900}
                          on={(v) => P([p[0], p[1], v, p[3]])}
                        />
                        <Tx
                          aria-label="Só depois de"
                          placeholder="Só depois de… (pode deixar vazio)"
                          v={p[3] ?? ''}
                          maxLength={160}
                          on={(v) => P([p[0], p[1], p[2], v])}
                        />
                      </div>
                    );
                  })}
                  <div>
                    <button
                      type="button"
                      className="b s"
                      onClick={() =>
                        L(i, [q[0], q[1], [...q[2], ['perc', 7, '']], q[3], q[4], q[5]])
                      }
                    >
                      Nova pista
                    </button>
                  </div>
                </div>
              </Bl>
            ))}
            <div>
              <button
                type="button"
                className="b p"
                onClick={() => M({ l: [...m.l, ['', '', [['perc', 7, '']], [], '']] })}
              >
                Novo lugar
              </button>
            </div>
          </div>
        )}
        {a === 'f' && (
          <div className="grid gap-4">
            {m.f.map((q, i) => (
              <Bl
                key={i}
                t={`Final ${i + 1}`}
                i={i}
                up={() => M({ f: sobe(m.f, i) })}
                on={() => M({ f: tira(m.f, i) })}
              >
                <Fd l="Nome">
                  <Tx v={q[0]} maxLength={80} on={(v) => M({ f: troca(m.f, i, [v, q[1]]) })} />
                </Fd>
                <Fd l="O que acontece">
                  <Tx
                    area
                    rows={3}
                    v={q[1]}
                    maxLength={900}
                    on={(v) => M({ f: troca(m.f, i, [q[0], v]) })}
                  />
                </Fd>
              </Bl>
            ))}
            <div>
              <button type="button" className="b p" onClick={() => M({ f: [...m.f, ['', '']] })}>
                Novo final
              </button>
            </div>
          </div>
        )}
      </div>
    </Mod>
  );
}
