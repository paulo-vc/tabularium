/* Criar vocação e ocupação, com a explicação do lado. */
import { useState, type ReactNode } from 'react';
import { APT, NAT, PER, TAG, type Dd, type Nat } from './base';
import {
  HV0,
  caraO,
  caraV,
  fazH,
  gravaVo,
  juntaVo,
  meuvo,
  quantasP,
  useVo,
  vidaO,
  type Hv,
  type Mo,
  type Mv,
} from './dados-meuvo';
import { download, pick } from './arq';
import { Medidor } from './Regua';
import { etiq, poeH } from './tipos';
import { JEITO } from './simbolos';
import { Cara, Placa } from './Simb';
import { Dado, Esc, EscD, Etq, Fd, IB, Ln, Mod, Ps, Ric, Seg, Tx, useApp } from './ui';
const PT = ['Iniciante', 'Veterano', 'Elite', 'Lenda'],
  D5 = [4, 6, 8, 10, 12] as const;
const Passo = ({ n, t, children }: { n: number; t: string; children: ReactNode }) => (
  <li>
    <i>{n}</i>
    <div>
      <h3>{t}</h3>
      <p>{children}</p>
    </div>
  </li>
);
/** As aulas. */
export const ComoV = () => (
  <ol className="gui2 um">
    <Passo n={1} t="Ache o talento">
      Vocação é aquilo que a pessoa sempre fez bem, e não o emprego. Complete a frase: “todo mundo
      chama ela quando precisa de alguém que…”.
    </Passo>
    <Passo n={2} t="Escolha um jeito de ajudar">
      As do livro fazem uma coisa só: somar dado, dar pontos, deixar algo mais fácil ou aumentar PV
      e PD. Uma ideia por habilidade já basta.
    </Passo>
    <Passo n={3} t="Ponha um preço">
      O padrão do livro é 2 PD para somar d4 em um atributo inteiro. Se só vale em ataque, soma d6
      pelo mesmo preço. Quanto menos situações, mais forte pode ser.
    </Passo>
    <Passo n={4} t="Faça crescer">
      A habilidade melhora no veterano, no elite e na lenda. O costume é subir um passo no dado e 1
      no custo: 2, 3, 4 e 5 PD, com d4, d6, d8 e d10.
    </Passo>
    <Passo n={5} t="Teste com uma pergunta">
      Ela vale a pena em metade das missões? Se é sempre, está forte. Se é quase nunca, abra um
      pouco.
    </Passo>
  </ol>
);
export const ComoO = () => (
  <ol className="gui2 um">
    <Passo n={1} t="Pense no dia a dia">
      Ocupação é o trabalho. Olhe as 12 do livro antes: advogado já cabe em Profissional de
      escritório, e enfermeira cabe em Médico.
    </Passo>
    <Passo n={2} t="Dois passos de atributo">
      Tudo começa em d6. Suba dois passos: um atributo em d10, ou dois em d8.
    </Passo>
    <Passo n={3} t="As perícias">
      São 6. Com Mente d8 são 7, e com d10 são 8. Cada campo de Aptidão conta como uma. Todas entram
      em d6.
    </Passo>
    <Passo n={4} t="A natureza">
      Trabalho de corpo é Física, de alma é Emocional, e o resto é Equilibrada. A ficha faz a conta
      de PV e PD.
    </Passo>
    <Passo n={5} t="Os itens do começo">
      Duas ou três coisas que ela teria na bolsa num dia comum. Uma delas deve ser inútil e querida.
    </Passo>
  </ol>
);
function EdH({ h, on, tira }: { h: Hv; on: (o: Partial<Hv>) => void; tira?: () => void }) {
  const L = (k: 'pd' | 'q', t: string) => (
      <div>
        <p className="lab">{t}</p>
        <div className="g4">
          {PT.map((p, i) => (
            <Ps
              key={p}
              l={p}
              v={h[k][i]}
              b={k === 'pd' ? 40 : 99}
              on={(v) => on({ [k]: h[k].map((z, j) => (j === i ? v : z)) })}
            />
          ))}
        </div>
      </div>
    ),
    poe = (s: string) => on({ x: `${h.x}${h.x && !/\s$/.test(h.x) ? ' ' : ''}${s}` }),
    [ab, setAb] = useState(h.ps.length > 0);
  return (
    <div className="cx">
      <div className="lin nw">
        <Tx
          aria-label="Nome da habilidade"
          className="gde"
          placeholder="Nome da habilidade"
          v={h.n}
          on={(n) => on({ n })}
          maxLength={60}
        />
        {tira && <IB n="x" s={17} t="Tirar habilidade" on={tira} />}
      </div>
      <Fd l="O que faz">
        <Tx
          area
          rows={4}
          v={h.x}
          on={(x) => on({ x })}
          placeholder="Em um *teste de Medicina*, gaste *{pd} PD* para somar +{dado}."
          maxLength={1200}
        />
      </Fd>
      <Fd l="O que ganha quando é aprimorada, se quiser">
        <Tx
          area
          rows={2}
          v={h.ap ?? ''}
          on={(ap) => on({ ap })}
          placeholder="O dado sobe um passo."
          maxLength={800}
        />
      </Fd>
      <div>
        <p className="lab">Pôr no texto o que muda com o nível</p>
        <div className="lin">
          <button type="button" className="ch" onClick={() => poe('gaste *{pd} PD* para')}>
            Custo em PD
          </button>
          <button type="button" className="ch" onClick={() => poe('somar +{dado}')}>
            Dado
          </button>
          <button type="button" className="ch" onClick={() => poe('*{n}*')}>
            Número
          </button>
        </div>
      </div>
      {/\{pd\}/i.test(h.x) && L('pd', 'Quanto custa em cada patamar')}
      {/\{dado\}/i.test(h.x) && (
        <div className="grid gap-2">
          <p className="lab">Qual dado em cada patamar</p>
          {PT.map((p, i) => (
            <div key={p} className="cat3">
              <b>{p}</b>
              <EscD
                l={p}
                v={h.d[i] as Dd}
                o={D5}
                on={(d) => on({ d: h.d.map((z, j) => (j === i ? d : z)) })}
              />
            </div>
          ))}
        </div>
      )}
      {/\{n\}/i.test(h.x) && L('q', 'O número em cada patamar')}
      {/\{(pd|dado)\}/i.test(h.x) && (
        <div>
          <button type="button" className="lk" onClick={() => setAb(!ab)}>
            {h.ps.length
              ? `Só em ${h.ps.length} ${h.ps.length > 1 ? 'perícias' : 'perícia'}`
              : 'Vale em qualquer teste. Escolher perícias'}
          </button>
          {ab && (
            <div className="lin mt-2">
              {PER.map((p) => (
                <button
                  key={p[0]}
                  type="button"
                  className={`ch${h.ps.includes(p[0]) ? ' on' : ''}`}
                  onClick={() =>
                    on({
                      ps: h.ps.includes(p[0]) ? h.ps.filter((z) => z !== p[0]) : [...h.ps, p[0]],
                    })
                  }
                >
                  {p[1]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <Esc
        l="Tipo"
        o={[['', 'A ficha decide'], ...TAG.map((t) => [t, t] as [string, string])]}
        v={h.t}
        on={(t) => on({ t })}
      />
    </div>
  );
}
export function EdVoc({ v0, ini, fim }: { v0?: Mv; ini?: Mv; fim: (n?: string) => void }) {
  const { toast } = useApp(),
    [v, setV] = useState<Mv>(
      v0 ?? ini ?? { n: '', r: '', it: '', h: [{ ...HV0 }, { ...HV0, t: 'Passiva' }] },
    ),
    [p, setP] = useState(0),
    M = (o: Partial<Mv>) => setV({ ...v, ...o }),
    n = v.n.trim(),
    dup = n !== v0?.n && meuvo().v.some((q) => q.n === n),
    ok = !!n && !dup,
    salva = () => {
      const l = meuvo(),
        x = { ...v, n, h: v.h.filter((h) => h.n || h.x) };
      if (!gravaVo({ ...l, v: v0 ? l.v.map((q) => (q.n === v0.n ? x : q)) : [...l.v, x] }))
        toast('A memória do navegador encheu');
      fim(n);
    };
  return (
    <div className="crh">
      <div className="grid gap-4">
        <Fd l="Nome da vocação">
          <Tx
            v={v.n}
            on={(z) => M({ n: z })}
            className="gde"
            placeholder="Sacerdotisa"
            maxLength={40}
          />
        </Fd>
        {dup && <p className="cta ru">Você já tem uma com esse nome.</p>}
        <Fd l="Em uma linha, o que é">
          <Tx
            v={v.r}
            on={(r) => M({ r })}
            placeholder="Sabe falar com o que não é daqui"
            maxLength={160}
          />
        </Fd>
        <Cara ic={v.ic ?? 'estrela'} cor={v.cor ?? JEITO[v.je ?? 'ver'][1]} on={(o) => M(o)} />
        <Esc
          l="Boa para"
          o={Object.entries(JEITO).map(([k, q]) => [k, q[0]] as const)}
          v={v.je ?? 'ver'}
          on={(je) => M({ je })}
        />
        {v.h.map((h, i) => (
          <EdH
            key={i}
            h={h}
            on={(o) => M({ h: v.h.map((z, j) => (j === i ? { ...z, ...o } : z)) })}
            tira={v.h.length > 1 ? () => M({ h: v.h.filter((_, j) => j !== i) }) : undefined}
          />
        ))}
        {v.h.length < 4 && (
          <button type="button" className="b s jsf" onClick={() => M({ h: [...v.h, { ...HV0 }] })}>
            Pôr outra habilidade
          </button>
        )}
        <p className="di">O costume é ter duas: uma ativa e uma passiva.</p>
        <div>
          <p className="lab">Perícias recomendadas</p>
          <div className="lin">
            {PER.map((z) => {
              const on = !!v.per?.includes(z[0]);
              return (
                <button
                  key={z[0]}
                  type="button"
                  className={`ch${on ? ' on' : ''}`}
                  aria-pressed={on}
                  onClick={() =>
                    M({ per: on ? v.per!.filter((w) => w !== z[0]) : [...(v.per ?? []), z[0]] })
                  }
                >
                  {z[1]}
                </button>
              );
            })}
          </div>
          {v.per?.includes('apt') && (
            <Fd l="Área da Aptidão">
              <Tx v={v.apt ?? ''} on={(apt) => M({ apt })} placeholder="Humanas" maxLength={30} />
            </Fd>
          )}
        </div>
        <details className="ops" open={!!(v.pv || v.pd)}>
          <summary>PV ou PD a mais</summary>
          {(['pv', 'pd'] as const).map((k) => (
            <div key={k} className="mt-2">
              <p className="lab">{k.toUpperCase()} em cada patamar</p>
              <div className="g4">
                {PT.map((q, i) => (
                  <Ps
                    key={q}
                    l={q}
                    v={v[k]?.[i] ?? 0}
                    b={99}
                    on={(n) =>
                      M({ [k]: [0, 1, 2, 3].map((j) => (j === i ? n : (v[k]?.[j] ?? 0))) })
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </details>
        <Fd l="Itens do começo, um por linha, se quiser">
          <Tx area rows={2} v={v.it} on={(it) => M({ it })} maxLength={400} />
        </Fd>
      </div>
      <div className="crp">
        <p className="lab">Como fica</p>
        <Seg
          o={PT.map((t, i) => [String(i), t] as const)}
          v={String(p)}
          on={(z) => setP(Number(z))}
        />
        {v.h.map((h, i) => {
          const q = poeH(fazH(n || 'Vocação', h, p));
          return (
            <div key={i} className="pre">
              <Etq v={3}>{h.n || n || 'Nome'}</Etq>
              <small>{h.x ? etiq(q) : ''}</small>
              <div className="ric">
                <Ric t={q.x || 'Escreva o que ela faz.'} />
                {q.ap && <Ric t={`*Aprimorada.* ${q.ap}`} />}
              </div>
              <Medidor u={q.uso} p={p} />
            </div>
          );
        })}
        <details className="ops" open={!v0}>
          <summary>Como criar uma vocação</summary>
          <ComoV />
        </details>
      </div>
      <div className="lin crs">
        <button type="button" className="b p" disabled={!ok} onClick={salva}>
          Guardar vocação
        </button>
        <button type="button" className="b" onClick={() => fim()}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
const NO: Record<string, string> = { f: 'Física', e: 'Emocional', q: 'Equilibrada' };
export function EdOcup({ o0, ini, fim }: { o0?: Mo; ini?: Mo; fim: (n?: string) => void }) {
  const { toast } = useApp(),
    [o, setO] = useState<Mo>(
      o0 ??
        ini ?? { n: '', r: '', at: [6, 6, 6], per: [], apt: [], pv: 9, pd: 9, nat: 'q', it: '' },
    ),
    [na, setNa] = useState(''),
    M = (x: Partial<Mo>) => setO({ ...o, ...x }),
    n = o.n.trim(),
    dup = n !== o0?.n && meuvo().o.some((q) => q.n === n),
    ps = o.at.reduce((t, d) => t + (d - 6) / 2, 0),
    T = quantasP(o.at[1]),
    u = o.per.length + o.apt.length,
    [pv, pd] = vidaO(o.at, o.nat),
    salva = () => {
      const l = meuvo(),
        x = { ...o, n };
      if (!gravaVo({ ...l, o: o0 ? l.o.map((q) => (q.n === o0.n ? x : q)) : [...l.o, x] }))
        toast('A memória do navegador encheu');
      fim(n);
    },
    poeA = () => {
      const t = na.trim();
      if (t && !o.apt.includes(t)) M({ apt: [...o.apt, t] });
      setNa('');
    };
  return (
    <div className="crh">
      <div className="grid gap-4">
        <Fd l="Nome da ocupação">
          <Tx
            v={o.n}
            on={(z) => M({ n: z })}
            className="gde"
            placeholder="Jornalista"
            maxLength={40}
          />
        </Fd>
        {dup && <p className="cta ru">Você já tem uma com esse nome.</p>}
        <Fd l="Em uma linha, o que é">
          <Tx
            v={o.r}
            on={(r) => M({ r })}
            placeholder="Pergunta o que ninguém quer responder"
            maxLength={160}
          />
        </Fd>
        <Cara ic={o.ic ?? 'maleta'} cor={o.cor ?? JEITO.ver[1]} on={(z) => M(z)} />
        <div className="grid gap-2">
          {(['Físico', 'Mente', 'Emoção'] as const).map((t, i) => (
            <div key={t} className="cat3">
              <b>{t}</b>
              <EscD
                l={t}
                v={o.at[i]}
                o={D5}
                on={(d) => M({ at: o.at.map((z, j) => (j === i ? d : z)) as Mo['at'] })}
              />
            </div>
          ))}
          <p className={`cta${ps === 2 ? ' ok' : ps > 2 ? ' ru' : ''}`}>
            {ps === 2
              ? 'Dois passos, igual às do livro.'
              : `Está em ${ps} ${Math.abs(ps) === 1 ? 'passo' : 'passos'}. As do livro têm 2.`}
          </p>
        </div>
        <div>
          <p className="lab">Perícias que ela recomenda</p>
          <div className="lin">
            {PER.filter((p) => p[0] !== 'apt').map((p) => (
              <button
                key={p[0]}
                type="button"
                className={`ch${o.per.includes(p[0]) ? ' on' : ''}`}
                aria-pressed={o.per.includes(p[0])}
                onClick={() =>
                  M({
                    per: o.per.includes(p[0]) ? o.per.filter((z) => z !== p[0]) : [...o.per, p[0]],
                  })
                }
              >
                {p[1]}
              </button>
            ))}
          </div>
          <p className="lab mt-2">Aptidão</p>
          <div className="lin">
            {[...new Set([...APT, ...o.apt])].map((a) => (
              <button
                key={a}
                type="button"
                className={`ch${o.apt.includes(a) ? ' on' : ''}`}
                aria-pressed={o.apt.includes(a)}
                onClick={() =>
                  M({ apt: o.apt.includes(a) ? o.apt.filter((z) => z !== a) : [...o.apt, a] })
                }
              >
                {a}
              </button>
            ))}
          </div>
          <div className="lin nw mt-2">
            <Tx
              aria-label="Outro campo de Aptidão"
              placeholder="Outro campo"
              v={na}
              on={setNa}
              maxLength={30}
            />
            <button type="button" className="b s" disabled={!na.trim()} onClick={poeA}>
              Pôr
            </button>
          </div>
          <p className={`cta mt-2${u === T ? ' ok' : u > T ? ' ru' : ''}`}>
            {u} de {T} perícias.
          </p>
        </div>
        <Esc
          l="Natureza"
          o={NAT.filter((q) => q[0] !== 'l').map((q) => [q[0], q[1]] as [Nat, string])}
          v={o.nat}
          on={(nat) => M({ nat })}
        />
        <Fd l="Itens do começo, um por linha, se quiser">
          <Tx area rows={2} v={o.it ?? ''} on={(it) => M({ it })} maxLength={400} />
        </Fd>
      </div>
      <div className="crp">
        <p className="lab">Como fica</p>
        <div className="pre">
          <Etq v={3}>{n || 'Nome'}</Etq>
          {o.r && <small>{o.r}</small>}
          <span className="ock">
            {o.at.map((d, i) => (
              <Dado key={i} d={d} s={34} />
            ))}
          </span>
          <p>
            <b className="ca">
              PV {pv}, PD {pd}
            </b>
            , natureza {NO[o.nat].toLowerCase()}
          </p>
          <p>
            {[
              ...o.per.map((k) => PER.find((p) => p[0] === k)![1]),
              ...o.apt.map((a) => `Aptidão (${a})`),
            ].join(', ') || 'Escolha as perícias.'}
          </p>
        </div>
        <details className="ops" open={!o0}>
          <summary>Como criar uma ocupação</summary>
          <ComoO />
        </details>
      </div>
      <div className="lin crs">
        <button type="button" className="b p" disabled={!n || dup} onClick={salva}>
          Guardar ocupação
        </button>
        <button type="button" className="b" onClick={() => fim()}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
/** A janela com tudo o que a pessoa criou. usaV e usaO põem na ficha. */
export function Oficina({
  a0 = 'v',
  novo,
  usaV,
  usaO,
  iniV,
  iniO,
}: {
  a0?: 'v' | 'o';
  iniV?: Mv;
  iniO?: Mo;
  novo?: boolean;
  usaV?: (n: string) => void;
  usaO?: (n: string) => void;
}) {
  const m = useVo(),
    { toast, close } = useApp(),
    [a, setA] = useState<'v' | 'o'>(a0),
    [ed, setEd] = useState<string | null>(novo ? '' : null),
    usa = a === 'v' ? usaV : usaO,
    fim = (n?: string) => {
      setEd(null);
      if (n && usa && novo) {
        usa(n);
        toast(`${n} na ficha`);
        close();
      } else if (n) toast(`${n} guardada`);
    },
    L = a === 'v' ? m.v : m.o;
  return (
    <Mod t="Vocações e ocupações" w={ed !== null ? 1040 : 760}>
      <div className="grid gap-4">
        {ed !== null ? (
          a === 'v' ? (
            <EdVoc key={ed} ini={iniV} v0={m.v.find((q) => q.n === ed)} fim={fim} />
          ) : (
            <EdOcup key={ed} ini={iniO} o0={m.o.find((q) => q.n === ed)} fim={fim} />
          )
        ) : (
          <>
            <Seg
              o={
                [
                  ['v', 'Vocações'],
                  ['o', 'Ocupações'],
                ] as const
              }
              v={a}
              on={setA}
            />
            <div className="lin">
              <button className="b p" onClick={() => setEd('')}>
                <Ln n="lapis" s={19} />
                Criar {a === 'v' ? 'vocação' : 'ocupação'}
              </button>
              <button
                className="b"
                onClick={async () => {
                  const f = await pick('.json,application/json');
                  if (!f) return;
                  try {
                    const o = JSON.parse(await f.text()),
                      n = juntaVo(o?.vocacoes);
                    toast(n ? `${n} carregadas` : 'Esse arquivo não tem vocação nem ocupação');
                  } catch {
                    toast('O arquivo não é um JSON válido.');
                  }
                }}
              >
                Carregar
              </button>
              {m.v.length + m.o.length > 0 && (
                <button
                  className="b"
                  onClick={async () =>
                    toast(
                      (await download(
                        'vocacoes-e-ocupacoes.json',
                        JSON.stringify({ app: 'segunda-ordem', v: 1, vocacoes: m }, null, 1),
                      ))
                        ? 'Arquivo salvo'
                        : 'O arquivo não foi salvo',
                    )
                  }
                >
                  Salvar todas
                </button>
              )}
            </div>
            {L.length ? (
              <div className="ell">
                {L.map((q) => (
                  <div key={q.n}>
                    <Placa
                      k={(a === 'v' ? caraV : caraO)(q.n).ic}
                      c={(a === 'v' ? caraV : caraO)(q.n).cor}
                      s={40}
                    />
                    <span className="flex-1">
                      <b>{q.n}</b>
                      <small className="di">{q.r}</small>
                    </span>
                    {usa && (
                      <button
                        className="b s p"
                        onClick={() => {
                          usa(q.n);
                          toast(`${q.n} na ficha`);
                          close();
                        }}
                      >
                        Usar
                      </button>
                    )}
                    <button className="b s" onClick={() => setEd(q.n)}>
                      Mudar
                    </button>
                    <IB
                      n="x"
                      s={17}
                      t={`Apagar ${q.n}`}
                      on={() =>
                        gravaVo(
                          a === 'v'
                            ? { ...m, v: m.v.filter((z) => z.n !== q.n) }
                            : { ...m, o: m.o.filter((z) => z.n !== q.n) },
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="vaz">
                {a === 'v' ? 'Nenhuma vocação sua ainda.' : 'Nenhuma ocupação sua ainda.'}
              </p>
            )}
            {a === 'v' ? <ComoV /> : <ComoO />}
          </>
        )}
      </div>
    </Mod>
  );
}
