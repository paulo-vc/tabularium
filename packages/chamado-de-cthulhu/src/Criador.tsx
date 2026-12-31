import type { Valores } from './tipos';
import { useState } from 'react';
import { Talentos } from './Historia';
import { EscolhaDeOcupacao, ResumoDaOcupacao } from './TelaDeOcupacoes';
import { Pericias } from './TelaDePericias';
import { dado, rolaFormula } from './dados';
import { CARACTERISTICAS } from './pericias';
import { FAIXAS_DE_IDADE, aplicaIdade, encheRecursos, sorteiaCaracteristicas } from './regras';
import { ANTECEDENTES } from './textos';
import { Campo, Figura, Janela, Numero, Texto, useFicha } from './ui';

export function Criador({ ini = 0 }: { ini?: number }) {
  const { s, c, up, hb, close, open } = useFicha();
  const [passo, setPasso] = useState(ini);
  const [mudou, setMudou] = useState('');
  const passos = [
    ['Atributos', <PassoDasCaracteristicas key="a" />],
    [
      'Idade',
      <div key="i" className="grid gap-3">
        <Campo l="Idade">
          <Numero
            v={s.idade}
            max={120}
            on={(valor) => up('campo idade', (antes) => ({ ...antes, idade: valor }))}
          />
        </Campo>
        <p className="cd">
          {
            (FAIXAS_DE_IDADE.find((faixa) => s.idade >= faixa[0] && s.idade <= faixa[1]) ??
              FAIXAS_DE_IDADE[1])[6]
          }
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="b p"
            onClick={() => {
              const mudou = aplicaIdade(s);
              up('idade', (antes) => encheRecursos({ ...antes, a: mudou.a }, hb));
              setMudou(mudou.x);
            }}
          >
            Aplicar a idade
          </button>
          <span role="status" className="dim2">
            {mudou && `${mudou}. Se tocar de novo, aplica outra vez.`}
          </span>
        </div>
        <p className="dim">
          Aplique uma vez só, depois dos atributos. Eu tiro do que estiver mais alto, e você ajusta
          à mão se quiser outro.
        </p>
      </div>,
    ],
    [
      'Ocupação',
      <div key="o" className="grid gap-3">
        <button className="b p" onClick={() => open(<EscolhaDeOcupacao g />)}>
          {s.oc ? `${s.oc}. Trocar` : 'Escolher ocupação'}
        </button>
        {c.oc && (
          <div className="cd">
            <ResumoDaOcupacao o={c.oc} a={c.amb} />
          </div>
        )}
      </div>,
    ],
    ['Perícias', <Pericias key="p" guia />],
    ...(s.op.pulp ? [['Talentos', <Talentos key="t" />]] : []),
    [
      'Quem é',
      <div key="q" className="grid gap-3">
        <div className="grid sm:grid-cols-2 gap-2">
          <Campo l="Nome">
            <Texto
              v={s.nome}
              on={(valor) => up('campo nome', (antes) => ({ ...antes, nome: valor }))}
            />
          </Campo>
          <Campo l="Residência">
            <Texto
              v={s.res}
              on={(valor) => up('campo res', (antes) => ({ ...antes, res: valor }))}
            />
          </Campo>
        </div>
        <button
          className="b"
          onClick={() => {
            const umDe = (lista: string[]) => lista[Math.floor(Math.random() * lista.length)];
            const epoca = c.amb;
            up('sorteio', (antes) => ({
              ...antes,
              nome: antes.nome || `${umDe(dado(2) > 1 ? epoca.nf : epoca.nm)} ${umDe(epoca.sn)}`,
              res: antes.res || umDe(epoca.loc),
              nas: antes.nas || umDe(epoca.loc),
              h: {
                ...antes.h,
                ...Object.fromEntries(
                  ANTECEDENTES.filter(
                    ([chave, , prontos]) => prontos.length && !antes.h[chave],
                  ).map(([chave, , prontos]) => [chave, umDe(prontos)]),
                ),
              },
            }));
          }}
        >
          Sortear o que falta
        </button>
        {ANTECEDENTES.slice(0, 6).map(([chave, nome]) => (
          <Campo key={chave} l={nome}>
            <Texto
              area
              rows={2}
              v={s.h[chave] ?? ''}
              on={(valor) =>
                up(`campo ${chave}`, (antes) => ({ ...antes, h: { ...antes.h, [chave]: valor } }))
              }
            />
          </Campo>
        ))}
      </div>,
    ],
  ];
  const atual = Math.min(passo, passos.length - 1);
  return (
    <Janela
      t="Criar investigador"
      w={940}
      full
      foot={
        <>
          <button className="b mr-auto" disabled={!atual} onClick={() => setPasso(atual - 1)}>
            Voltar
          </button>
          {atual < passos.length - 1 ? (
            <button className="b p" onClick={() => setPasso(atual + 1)}>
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
            key={i}
            className={`b s${i === atual ? ' sel' : ''}`}
            aria-current={i === atual}
            onClick={() => setPasso(i)}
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
  const { s, up, hb } = useFicha();
  const soma = CARACTERISTICAS.reduce((soma, [chave]) => soma + s.a[chave], 0);
  const usa = (a: Valores, sorte?: number) =>
    up('atributos', (antes) => encheRecursos({ ...antes, a: a, sorte: sorte ?? antes.sorte }, hb));
  const sorte = () => rolaFormula('3d6').t * 5;
  const PRONTOS = [80, 70, 60, 60, 50, 50, 50, 40];
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <button className="b p" onClick={() => usa(sorteiaCaracteristicas(), sorte())}>
          Rolar tudo
        </button>
        <button
          className="b"
          onClick={() => {
            const chaves = [...CARACTERISTICAS.map((caracteristica) => caracteristica[0])].sort(
              () => Math.random() - 0.5,
            );
            usa(
              Object.fromEntries(chaves.map((item, i) => [item, PRONTOS[i]])) as Valores,
              sorte(),
            );
          }}
        >
          Valores prontos
        </button>
        <button
          className="b"
          onClick={() =>
            usa(Object.fromEntries(CARACTERISTICAS.map(([chave]) => [chave, 50])) as Valores)
          }
        >
          Zerar em 50
        </button>
      </div>
      <p className="dim">
        {
          'Os valores prontos são 80, 70, 60, 60, 50, 50, 50 e 40, sorteados. Você pode trocar qualquer número. Soma agora: '
        }
        <b>{soma}</b>. Quem compra por pontos usa 460.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {CARACTERISTICAS.map(([chave, sigla, nome, dados]) => (
          <Campo key={chave} l={`${sigla}, ${nome}`}>
            <div className="flex gap-1">
              <Numero
                v={s.a[chave]}
                max={999}
                on={(valor) =>
                  up('atributos', (antes) => ({ ...antes, a: { ...antes.a, [chave]: valor } }))
                }
              />
              <button
                className="b s"
                title={`Rolar ${dados} x5`}
                aria-label={`Rolar ${nome}`}
                onClick={() =>
                  up('atributos', (antes) => ({
                    ...antes,
                    a: { ...antes.a, [chave]: rolaFormula(dados).t * 5 },
                  }))
                }
              >
                <Figura n="dado" s={18} />
              </button>
            </div>
          </Campo>
        ))}
        <Campo l="Sorte">
          <div className="flex gap-1">
            <Numero
              v={s.sorte}
              max={99}
              on={(valor) => up('Sorte', (antes) => ({ ...antes, sorte: valor }))}
            />
            <button
              className="b s"
              aria-label="Rolar Sorte"
              onClick={() => up('Sorte', (antes) => ({ ...antes, sorte: sorte() }))}
            >
              <Figura n="dado" s={18} />
            </button>
          </div>
        </Campo>
      </div>
    </div>
  );
}
