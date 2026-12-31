/* A cabeça do agente: laços, motivações, traumas, adaptação e a cena em casa. */
import { useState } from 'react';
import { DESASTRE, SUCESSO, dado, umDe } from './dados';
import { ganhoEmCasa } from './mente';
import { ANTINATURAL, CARACTERISTICAS } from './pericias';
import { SEM_PONTOS, mudaLaco, novoId } from './regras';
import { useRolagem } from './Rolagem';
import { Traumas } from './Sanidade';
import { CENAS_EM_CASA, LACOS, MOTIVACOES } from './textos';
import type { Chave, Costume, Ficha, Laco } from './tipos';
import { BotaoIcone, Campo, Janela, Numero, Painel, Texto, useFicha } from './ui';

export function Adaptacao({ k, l }: { k: Costume; l: string }) {
  const { s, up } = useFicha();
  const quanto = s[k];
  return (
    <div className="ada">
      <span>{l}</span>
      {[1, 2, 3].map((item) => (
        <button
          key={item}
          className={quanto >= item ? 'on' : ''}
          aria-label={`${l}: ${item} de 3`}
          aria-pressed={quanto >= item}
          onClick={() =>
            up('adaptação', (antes) => ({ ...antes, [k]: antes[k] === item ? item - 1 : item }))
          }
        />
      ))}
      <em>{quanto >= 3 ? 'adaptado' : ''}</em>
    </div>
  );
}

export function Lacos({ guia }: { guia?: boolean }) {
  const { s, c, up } = useFicha();
  const muda = (id: string, parte: Partial<Laco>) =>
    up('campo laço', (antes) => ({
      ...antes,
      lac: antes.lac.map((laco) => (laco.id === id ? { ...laco, ...parte } : laco)),
    }));
  const novo = () =>
    up('laço', (antes) => {
      const livres = LACOS.filter((nome) => !antes.lac.some(({ n }) => n === nome));
      const nome = guia && livres.length ? umDe(livres) : '';
      return { ...antes, lac: [...antes.lac, { id: novoId(), n: nome, x: '', v: antes.a.car }] };
    });
  const passo = (laco: Laco, quanto: number, sinal: string) => (
    <button
      aria-label={`${laco.n}: ${quanto > 0 ? 'mais' : 'menos'} 1`}
      onClick={() => up('laço', (antes) => ({ ...antes, lac: mudaLaco(antes, laco.id, quanto) }))}
    >
      {sinal}
    </button>
  );
  return (
    <section className="pan">
      <div className="pt">
        <h2>Laços{guia ? ` (${s.lac.length} de ${c.nl})` : ''}</h2>
        <button className="b s p" onClick={novo}>
          {guia ? 'Sortear um' : 'Novo laço'}
        </button>
      </div>
      <div className="grid gap-2">
        {s.lac.map((laco) => (
          <div key={laco.id} className={`lac${laco.v <= 0 ? ' fora' : ''}`}>
            <div className="grid gap-1.5 min-w-0">
              <Texto
                aria-label="Quem é"
                placeholder="Quem é"
                v={laco.n}
                on={(valor) => muda(laco.id, { n: valor })}
              />
              <Texto
                aria-label="Anotação"
                placeholder="Como vocês estão"
                className="!text-[.92rem]"
                v={laco.x}
                on={(valor) => muda(laco.id, { x: valor })}
              />
            </div>
            <div className="lav">
              {passo(laco, -1, '−')}
              <Numero
                aria-label={`Força do laço ${laco.n}`}
                v={laco.v}
                max={99}
                on={(valor) => muda(laco.id, { v: valor })}
              />
              {passo(laco, 1, '+')}
            </div>
            <BotaoIcone
              n="x"
              t={`Tirar ${laco.n || 'laço'}`}
              on={() =>
                up('laço', (antes) => ({
                  ...antes,
                  lac: antes.lac.filter(({ id }) => id !== laco.id),
                }))
              }
            />
          </div>
        ))}
        {!s.lac.length && (
          <p className="dim">
            {'Ninguém. Sua profissão dá '}
            {c.nl}.
          </p>
        )}
      </div>
      <p className="dim text-[.88rem] mt-2">Cada laço começa com o seu CAR. Em zero, acabou.</p>
    </section>
  );
}

export function Motivacoes({ guia }: { guia?: boolean }) {
  const { s, up } = useFicha();
  return (
    <section className="pan">
      <div className="pt">
        <h2>Motivações</h2>
        <button
          className="b s"
          disabled={s.mot.length >= 5}
          onClick={() =>
            up('motivação', (antes) => ({
              ...antes,
              mot: [
                ...antes.mot,
                guia ? umDe(MOTIVACOES.filter((uma) => !antes.mot.includes(uma))) : '',
              ],
            }))
          }
        >
          {guia ? 'Sortear uma' : 'Nova'}
        </button>
      </div>
      <div className="grid gap-1.5">
        {s.mot.map((motivacao, i) => (
          <div key={i} className="flex gap-1.5">
            <Texto
              aria-label={`Motivação ${i + 1}`}
              v={motivacao}
              on={(valor) =>
                up('campo motivação', (antes) => ({
                  ...antes,
                  mot: antes.mot.map((uma, i2) => (i2 === i ? valor : uma)),
                }))
              }
            />
            <BotaoIcone
              n="x"
              t="Riscar"
              on={() =>
                up('motivação', (antes) => ({
                  ...antes,
                  mot: antes.mot.filter((_, i2) => i2 !== i),
                }))
              }
            />
          </div>
        ))}
        {!s.mot.length && <p className="dim">Até cinco coisas que fazem você levantar da cama.</p>}
      </div>
      {!guia && <p className="dim text-[.88rem] mt-2">Quando vier um transtorno, risque uma.</p>}
    </section>
  );
}

export function Mente() {
  const { open } = useFicha();
  return (
    <div className="g2">
      <div className="grid gap-4">
        <Lacos />
        <Painel
          t="Entre operações"
          end={
            <button className="b s p" onClick={() => open(<EmCasa />)}>
              Ir para casa
            </button>
          }
        >
          <p className="dim2">
            Uma cena por operação para cada agente: cuidar de alguém, sumir, tratar a cabeça ou
            cavar o caso mais fundo.
          </p>
        </Painel>
      </div>
      <div className="grid gap-4">
        <Motivacoes />
        <Traumas />
        <Painel t="Adaptação">
          <div className="grid gap-2">
            <Adaptacao k="vio" l="Violência" />
            <Adaptacao k="des" l="Desamparo" />
          </div>
          <p className="dim text-[.9rem] mt-2">
            O teste de Sanidade marca sozinho. Se vier uma crise, as marcas desse tipo somem.
          </p>
        </Painel>
      </div>
    </div>
  );
}

/** O que cada cena rola, e o que muda na ficha pelo nível do teste. */
export function EmCasa() {
  const { s, c, up, close } = useFicha();
  const { teste } = useRolagem();
  const [cena, setCena] = useState('laco');
  const [laco, setLaco] = useState(s.lac.find(({ v }) => v > 0)?.id ?? '');
  const [pericia, setPericia] = useState('');
  const [atributo, setAtributo] = useState<Chave>('for');
  const [fim, setFim] = useState('');
  const teto = Math.min(c.sanM, s.a.pod * 5);
  /** Ir cuidar de si custa tempo com alguém. */
  const custa = !['laco', 'novo'].includes(cena) && !!laco;

  const comSanidade = (ficha: Ficha, quanto: number): Ficha => ({
    ...ficha,
    san:
      quanto > 0
        ? Math.max(ficha.san, Math.min(teto, ficha.san + quanto))
        : Math.max(0, ficha.san + quanto),
  });
  const rola = (n: string, k: number, conta: (nivel: number) => string) => {
    if (custa) up('laço', (antes) => ({ ...antes, lac: mudaLaco(antes, laco, -1) }));
    teste({ n, k, puro: true, fim: (nivel) => setFim(conta(nivel)) });
  };
  /** Um teste que só mexe na Sanidade. */
  const cuida = (n: string, k: number, ganho: (nivel: number) => number, frases: string[]) =>
    rola(n, k, (nivel) => {
      const quanto = nivel >= SUCESSO || nivel === DESASTRE ? ganho(nivel) : 0;
      up('casa', (antes) => comSanidade(antes, quanto));
      return quanto > 0
        ? `Recuperou até ${quanto} de Sanidade.`
        : quanto < 0
          ? `${frases[0]} Perdeu ${-quanto} de Sanidade.`
          : frases[1];
    });

  const CENAS: Record<string, () => void> = {
    laco: () =>
      rola('CAR', s.a.car * 5, (nivel) => {
        const nome = s.lac.find(({ id }) => id === laco)?.n || 'O laço';
        if (nivel >= SUCESSO) {
          const ganho = ganhoEmCasa(nivel, 6);
          up('casa', (antes) => comSanidade({ ...antes, lac: mudaLaco(antes, laco, ganho) }, 1));
          return `${nome} ganhou ${ganho} e você recuperou 1 de Sanidade.`;
        }
        if (nivel === DESASTRE) {
          const perda = dado(4);
          up('casa', (antes) => comSanidade({ ...antes, lac: mudaLaco(antes, laco, -perda) }, -1));
          return `Deu tudo errado. ${nome} perdeu ${perda} e você, 1 de Sanidade.`;
        }
        return 'Ficou por isso mesmo.';
      }),
    natureza: () =>
      cuida('Sanidade', s.san, (n) => (n === DESASTRE ? -dado(4) : ganhoEmCasa(n, 4)), [
        'Piorou.',
        'Não ajudou.',
      ]),
    motiv: () =>
      cuida('Sanidade', s.san, (n) => (n === DESASTRE ? -1 : n > 3 ? dado(4) : 1), [
        'Não deu certo.',
        'Não ajudou.',
      ]),
    terapia: () =>
      cuida('Sorte', 50, (n) => (n === DESASTRE ? -1 : ganhoEmCasa(n, 6)), [
        'O terapeuta desconfiou.',
        'Sessão perdida.',
      ]),
    novo: () =>
      rola('CAR', s.a.car * 5, (nivel) => {
        if (nivel < SUCESSO) return 'Não deu liga.';
        const v = Math.ceil(s.a.car / 2);
        up('casa', (antes) => ({
          ...antes,
          lac: [...antes.lac, { id: novoId(), n: 'Pessoa nova', x: '', v }],
        }));
        return `Surgiu um laço de ${v}. Dê um nome a ele.`;
      }),
    pericia: () =>
      rola(pericia, c.P[pericia]?.t ?? 0, (nivel) => {
        if (nivel >= SUCESSO) return 'Você já sabia isso.';
        const ganho = dado(10);
        up('casa', (antes) => {
          const pontos = antes.sk[pericia] ?? SEM_PONTOS;
          return {
            ...antes,
            sk: { ...antes.sk, [pericia]: { ...pontos, x: pontos.x + ganho } },
          };
        });
        return `${pericia} subiu ${ganho}.`;
      }),
    atrib: () =>
      rola(atributo.toUpperCase(), s.a[atributo] * 5, (nivel) => {
        if (nivel >= SUCESSO) return 'Não mudou nada.';
        up('casa', (antes) => ({
          ...antes,
          a: {
            ...antes.a,
            [atributo]: Math.max(antes.a[atributo], Math.min(18, antes.a[atributo] + 1)),
          },
        }));
        return `${atributo.toUpperCase()} subiu 1.`;
      }),
    caso: () =>
      rola('INT', s.a.int * 5, (nivel) => {
        if (nivel >= SUCESSO) return 'Achou uma pista. Peça ao mestre.';
        up('casa', (antes) => comSanidade(antes, -1));
        return 'Nada, e perdeu 1 de Sanidade.';
      }),
  };
  return (
    <Janela
      t="Em casa"
      w={640}
      foot={
        fim ? (
          <button className="b p" onClick={close}>
            Pronto
          </button>
        ) : (
          <button
            className="b p"
            disabled={(cena === 'laco' && !laco) || (cena === 'pericia' && !pericia)}
            onClick={() => CENAS[cena]()}
          >
            Fazer a cena
          </button>
        )
      }
    >
      {fim ? (
        <p className="cd" role="status">
          {fim}
          {custa ? ' O tempo longe custou 1 de um laço.' : ''}
        </p>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-1.5">
            {CENAS_EM_CASA.map(([chave, nome, resumo]) => (
              <button
                key={chave}
                className={`opt${cena === chave ? ' sel' : ''}`}
                aria-pressed={cena === chave}
                onClick={() => setCena(chave)}
              >
                <span>
                  <b>{nome}</b>
                  <span className="block dim2 text-[.9rem]">{resumo}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-2 mt-3">
            {cena !== 'novo' && s.lac.length > 0 && (
              <Campo l={cena === 'laco' ? 'Quem' : 'Quem sente a sua falta (perde 1)'}>
                <select value={laco} onChange={(evento) => setLaco(evento.target.value)}>
                  {cena !== 'laco' && <option value="">Ninguém</option>}
                  {s.lac.map((um) => (
                    <option key={um.id} value={um.id}>
                      {um.n || 'Sem nome'}, {um.v}
                    </option>
                  ))}
                </select>
              </Campo>
            )}
            {cena === 'pericia' && (
              <Campo l="Qual perícia">
                <select value={pericia} onChange={(evento) => setPericia(evento.target.value)}>
                  <option value="">Escolher</option>
                  {c.ps
                    .filter(({ k }) => k !== ANTINATURAL)
                    .map(({ k, t }) => (
                      <option key={k} value={k}>
                        {k}, {t}
                      </option>
                    ))}
                </select>
              </Campo>
            )}
            {cena === 'atrib' && (
              <Campo l="Qual atributo">
                <select
                  value={atributo}
                  onChange={(evento) => setAtributo(evento.target.value as Chave)}
                >
                  {CARACTERISTICAS.map(([chave, , nome]) => (
                    <option key={chave} value={chave}>
                      {nome}
                    </option>
                  ))}
                </select>
              </Campo>
            )}
          </div>
          <p className="dim text-[.88rem] mt-3">
            {'Em casa a Sanidade volta até '}
            {teto}, no máximo.
          </p>
        </>
      )}
    </Janela>
  );
}
