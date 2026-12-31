import { useState, type ReactNode } from 'react';
import { Lacos, Motivacoes } from './TelaDaMente';
import { EscolhaDeOcupacao, ResumoDaOcupacao } from './TelaDeOcupacoes';
import { Pericias } from './TelaDePericias';
import { dado, umDe } from './dados';
import { CARACTERISTICAS } from './pericias';
import {
  CONJUNTOS,
  agenteSorteado,
  distribuiAtributos,
  comPassado,
  encheRecursos,
  idadeSorteada,
  nomeSorteado,
} from './regras';
import { novoTrauma } from './mente';
import { PASSADOS } from './textos';
import type { CampoDaFicha, Valores } from './tipos';
import { Campo, Janela, Numero, Texto, useFicha } from './ui';

export function Criador({ ini = 0 }: { ini?: number }) {
  const { s, c, up, hb, close, open } = useFicha();
  const [atual, setAtual] = useState(ini);
  const passos: [string, ReactNode][] = [
    ['Atributos', <PassoDasCaracteristicas key="a" />],
    [
      'Profissão',
      <div key="p" className="grid gap-3">
        <button className="b p" onClick={() => open(<EscolhaDeOcupacao g />)}>
          {s.prof ? `${s.prof}. Trocar` : 'Escolher profissão'}
        </button>
        {c.pr && (
          <>
            <div className="cd">
              <ResumoDaOcupacao o={c.pr} />
            </div>
            {c.pr.q > 0 && (
              <div>
                <p className="lab">
                  {'Escolha '}
                  {c.pr.q}
                  {': '}
                  {s.esc.length}
                  {' de '}
                  {c.pr.q}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {c.pr.op.map(([chave, valor]) => {
                    const escolhida = s.esc.includes(chave);
                    return (
                      <button
                        key={chave}
                        className={`b s${escolhida ? ' sel' : ''}`}
                        aria-pressed={escolhida}
                        disabled={!escolhida && c.falta <= 0}
                        onClick={() =>
                          up('escolha', (antes) => ({
                            ...antes,
                            esc: escolhida
                              ? antes.esc.filter((pericia) => pericia !== chave)
                              : [...antes.esc, chave],
                          }))
                        }
                      >
                        {chave} {valor}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>,
    ],
    ['Bônus', <Pericias key="b" guia />],
    [
      'Laços',
      <div key="l" className="grid md:grid-cols-2 gap-3 items-start">
        <Lacos guia />
        <Motivacoes guia />
      </div>,
    ],
    [
      'Passado',
      <div key="v" className="grid gap-1.5">
        <p className="dim2 mb-1">Opcional. Para quem já chega quebrado.</p>
        {[['', 'Ainda inteiro', 'Primeira operação. Nada mudou.'], ...PASSADOS].map(
          ([chave, nome, resumo]) => (
            <button
              key={chave}
              className={`opt${s.vet === chave ? ' sel' : ''}`}
              aria-pressed={s.vet === chave}
              onClick={() =>
                up('passado', (antes) =>
                  comPassado(antes, chave, hb, [novoTrauma('Paranoia', 'Passado')]),
                )
              }
            >
              <span>
                <b>{nome}</b>
                <span className="block dim2">{resumo}</span>
              </span>
            </button>
          ),
        )}
      </div>,
    ],
    [
      'Quem é',
      <div key="q" className="grid sm:grid-cols-2 gap-2">
        {(
          [
            ['nome', 'Nome'],
            ['cod', 'Codinome'],
            ['emp', 'Para quem trabalha'],
            ['idade', 'Idade'],
            ['nac', 'Nasceu em'],
            ['edu', 'Formação'],
          ] satisfies [CampoDaFicha, string][]
        ).map(([chave, nome]) => (
          <Campo key={chave} l={nome}>
            <Texto
              v={s[chave]}
              on={(valor) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor }))}
            />
          </Campo>
        ))}
        <button
          className="b sm:col-span-2"
          onClick={() =>
            up('sorteio', (antes) => ({
              ...antes,
              nome: antes.nome || nomeSorteado(c.op),
              emp: antes.emp || umDe(c.op.emp),
              idade: antes.idade || idadeSorteada(),
              cod:
                antes.cod ||
                umDe([
                  'Cinza',
                  'Âncora',
                  'Fósforo',
                  'Navalha',
                  'Domingo',
                  'Lince',
                  'Pároco',
                  'Vértice',
                ]),
            }))
          }
        >
          Sortear o que falta
        </button>
      </div>,
    ],
  ];
  return (
    <Janela
      t="Criar agente"
      w={960}
      full
      foot={
        <>
          <button className="b mr-auto" disabled={!atual} onClick={() => setAtual(atual - 1)}>
            Voltar
          </button>
          {!atual && (
            <button
              className="b"
              onClick={() => {
                up('tudo', (antes) => agenteSorteado(antes, hb, c.op));
                close();
              }}
            >
              Sortear o agente inteiro
            </button>
          )}
          {atual < passos.length - 1 ? (
            <button className="b p" onClick={() => setAtual(atual + 1)}>
              Continuar
            </button>
          ) : (
            <button
              className="b p"
              onClick={() => {
                up('pronto', (antes) => encheRecursos(antes, hb));
                close();
              }}
            >
              Abrir a ficha
            </button>
          )}
        </>
      }
    >
      <nav className="flex flex-wrap gap-1.5 mb-4" aria-label="Passos">
        {passos.map(([nome], i) => (
          <button
            key={nome}
            className={`b s${i === atual ? ' sel' : ''}`}
            aria-current={i === atual}
            onClick={() => setAtual(i)}
          >
            {i + 1}
            {'. '}
            {nome}
          </button>
        ))}
      </nav>
      {passos[atual][1]}
    </Janela>
  );
}

function PassoDasCaracteristicas() {
  const { s, c, up, hb } = useFicha();
  const soma = CARACTERISTICAS.reduce((total, [chave]) => total + s.a[chave], 0);
  const usa = (a: Valores) =>
    up('atributos', (antes) =>
      encheRecursos(
        {
          ...antes,
          a,
          vet: '',
          vio: 0,
          des: 0,
          lac: antes.lac.map((item) => ({ ...item, v: a.car })),
        },
        hb,
      ),
    );
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <button
          className="b p"
          onClick={() =>
            usa(
              distribuiAtributos(
                Array.from({ length: 6 }, () => {
                  const saiu = [dado(6), dado(6), dado(6), dado(6)];
                  return saiu.reduce((total, um) => total + um, 0) - Math.min(...saiu);
                }),
                c.pr,
              ),
            )
          }
        >
          Rolar 4d6 e tirar o menor
        </button>
        {CONJUNTOS.map((item) => (
          <button
            key={item.join()}
            className="b"
            onClick={() => usa(distribuiAtributos(item, c.pr))}
          >
            {item.join(' ')}
          </button>
        ))}
      </div>
      <p role="status">
        {'Soma '}
        <b>{soma}</b>. Para comprar por pontos, a soma é 72, de 3 a 18 em cada um.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {CARACTERISTICAS.map(([chave, , nome]) => (
          <div key={chave} className="cd">
            <p className="lab">{nome}</p>
            <div className="lav">
              <button
                aria-label={`${nome}: menos 1`}
                onClick={() => usa({ ...s.a, [chave]: Math.max(3, s.a[chave] - 1) })}
              >
                −
              </button>
              <Numero
                aria-label={nome}
                v={s.a[chave]}
                max={18}
                on={(valor) => usa({ ...s.a, [chave]: valor })}
              />
              <button
                aria-label={`${nome}: mais 1`}
                onClick={() => usa({ ...s.a, [chave]: Math.min(18, s.a[chave] + 1) })}
              >
                +
              </button>
            </div>
            <p className="dim text-[.88rem] mt-1">{s.a[chave] * 5}%</p>
          </div>
        ))}
      </div>
      <p className="cd">
        {'Vida '}
        <b>{c.pvM}</b>
        {', Vontade '}
        <b>{c.vonM}</b>
        {', Sanidade '}
        <b>{s.a.pod * 5}</b>
        {', ruptura '}
        <b>{s.a.pod * 4}</b>.
      </p>
    </div>
  );
}
