/* As rolagens: o teste, o combate e o dano, com forçar e comprar sucesso. */
import { createContext, useContext, useState, type ReactNode } from 'react';
import { dado, NIVEIS, nivelDoTeste, rolaFormula, type Rolada } from './dados';
import { acumula, destinosDe, dificuldade, falhaNaRegiao } from './automacao';
import { contas, NOME_DA_REGIAO, partesDe } from './regras';
import type { DaFicha } from './ui';
import type { Destino, Parte, Rolagem as DaMesa, Zona } from './tipos';

/** De quem é a rolagem: a ficha que sofre o preço de forçar e que gasta Coragem. */
type Dona = Pick<DaFicha, 's' | 'up'>;
interface UmDado {
  r: number;
  /** O que forçar somou. */
  f?: number;
  /** Virou Sucesso Regular com Coragem. */
  pago?: boolean;
  regiao?: Parte;
}
/** Em quem o Teste de Combate acerta. */
interface Alvo {
  n: string;
  /** Recebe quanto de Proteção o teste tira. */
  acerta: (protecao: number) => void;
}
interface Teste {
  id: number;
  n: string;
  zona: Zona;
  esp: boolean;
  /** Soma além da especialidade. */
  mais?: number;
  /** Teste de Combate: um dado para cada região arriscada. */
  combate?: boolean;
  ds: UmDado[];
  dona?: Dona | undefined;
  /** PE de forçar, ainda sem região. */
  preco?: number;
  /** O que fazer com o resultado. Na disputa, é quem rolou que diz se venceu. */
  fim?: { disputa: boolean; faz: () => void } | undefined;
  /** O PE das falhas já foi para as regiões. */
  sofreu?: boolean;
  alvo?: Alvo | undefined;
}
interface Solto {
  id: number;
  n: string;
  rolada: Rolada;
}
interface DaRolagem {
  fechaDados?: (() => void) | undefined;
  testa: (teste: Pick<Teste, 'n' | 'zona' | 'esp' | 'mais' | 'dona' | 'fim'>) => void;
  combate: (regioes: Parte[], esp: boolean, dona: Dona, alvo?: Alvo) => void;
  /** O Teste de Combate de uma Ameaça: um dado por região. Devolve quanto tira de Proteção. */
  ataca: (nome: string, quantos: number, zona: Zona, quieto?: boolean) => number;
  /** Rola uma fórmula e devolve o total. `quieto`: sem os dados e o aviso por cima do palco. */
  solta: (nome: string, formula: string, quieto?: boolean) => number;
}

const Contexto = createContext<DaRolagem | null>(null);
export const useRolagem = () => {
  const daRolagem = useContext(Contexto);
  if (!daRolagem) throw new Error('Fora da ficha');
  return daRolagem;
};

let contador = 0;
const somaDe = ({ esp, mais = 0 }: Pick<Teste, 'esp' | 'mais'>, { f = 0 }: UmDado) =>
  (esp ? 2 : 0) + mais + f;
const nivelDe = (teste: Pick<Teste, 'esp' | 'mais' | 'zona'>, um: UmDado) =>
  um.pago ? 2 : nivelDoTeste(um.r, somaDe(teste, um), teste.zona);
/** Quanto o Teste de Combate tira de Proteção, e o PE de cada região que falhou. */
const saldo = (teste: Teste) => {
  const niveis = teste.ds.map((um) => nivelDe(teste, um));
  return {
    protecao: niveis.reduce<number>((soma, nivel) => soma + Math.max(0, nivel - 1), 0),
    pe: niveis.map((nivel): number => (nivel === 0 ? 2 : nivel === 1 ? 1 : 0)),
  };
};

/** `avisa` leva cada rolagem para a mesa do app. */
export function Rolagem({
  children,
  avisa,
  fechaDados,
}: {
  children: ReactNode;
  fechaDados?: (() => void) | undefined;
  avisa?: ((rolagem: DaMesa) => void) | undefined;
}) {
  const [teste, setTeste] = useState<Teste | null>(null);
  const [solto, setSolto] = useState<Solto | null>(null);

  const mostra = (novo: Teste) => {
    setSolto(null);
    setTeste(novo);
  };
  const conta = (novo: Teste, sufixo = '') => {
    if (novo.combate) {
      const { protecao, pe } = saldo(novo);
      const total = pe.reduce((soma, cada) => soma + cada, 0);
      avisa?.({
        titulo: `Combate${sufixo}: tira ${protecao} de Proteção${total ? `, sofre ${total} PE` : ''}`,
        dados: novo.ds.map(({ r }) => ({ faces: 20, valor: r })),
        soma: 0,
      });
      return;
    }
    const [um] = novo.ds;
    avisa?.({
      titulo: `${novo.n}${sufixo}: ${NIVEIS[nivelDe(novo, um)].toLowerCase()}`,
      dados: [{ faces: 20, valor: um.r }, ...(um.f ? [{ faces: 4, valor: um.f }] : [])],
      soma: (novo.esp ? 2 : 0) + (novo.mais ?? 0),
    });
  };
  const testa: DaRolagem['testa'] = (pedido) => {
    const novo = { ...pedido, id: ++contador, ds: [{ r: dado(20) }] };
    conta(novo);
    mostra(novo);
  };
  const combate: DaRolagem['combate'] = (regioes, esp, dona, alvo) => {
    const novo: Teste = {
      id: ++contador,
      n: alvo ? `Atacar ${alvo.n}` : 'Teste de Combate',
      alvo,
      zona: dificuldade(dona.s, 'combate').zona,
      esp,
      combate: true,
      dona,
      ds: regioes.map((regiao) => ({ r: dado(20), regiao })),
    };
    conta(novo);
    mostra(novo);
  };
  const solta: DaRolagem['solta'] = (n, formula, quieto) => {
    const rolada = rolaFormula(formula);
    const { t, ds } = rolada;
    if (!quieto)
      avisa?.({ titulo: n, dados: ds, soma: t - ds.reduce((soma, { valor }) => soma + valor, 0) });
    setTeste(null);
    setSolto(quieto ? null : { id: ++contador, n, rolada });
    return t;
  };

  const ataca: DaRolagem['ataca'] = (n, quantos, zona, quieto) => {
    const saidas = Array.from({ length: quantos }, () => dado(20));
    const t = saidas.reduce((soma, r) => soma + Math.max(0, nivelDoTeste(r, 0, zona) - 1), 0);
    const titulo = `${n}: tira ${t} de Proteção`;
    if (!quieto) avisa?.({ titulo, dados: saidas.map((valor) => ({ faces: 20, valor })), soma: 0 });
    setTeste(null);
    setSolto(
      quieto ? null : { id: ++contador, n: titulo, rolada: { t, x: saidas.join(', '), ds: [] } },
    );
    return t;
  };

  const muda = (i: number, parte: Partial<UmDado>, mais: Partial<Teste> = {}, sufixo = '') => {
    if (!teste) return;
    const novo = {
      ...teste,
      ...mais,
      ds: teste.ds.map((um, j) => (j === i ? { ...um, ...parte } : um)),
    };
    setTeste(novo);
    if (sufixo) conta(novo, sufixo);
  };
  const gasta = (quanto: number) =>
    teste?.dona?.up('coragem', (antes) => ({
      ...antes,
      corOv: Math.max(0, contas(antes).coragem - quanto),
    }));

  return (
    <Contexto.Provider value={{ testa, combate, ataca, solta, fechaDados }}>
      {children}
      {solto && (
        <div key={solto.id} className="saida" role="status">
          <span className="valor">{solto.rolada.t}</span>
          <div>
            <b>{solto.n}</b>
            <div className="fraco">{solto.rolada.x}</div>
          </div>
          <button className="x" aria-label="Fechar resultado" onClick={() => setSolto(null)}>
            ✕
          </button>
        </div>
      )}
      {teste && (
        <div key={teste.id} className="saida" role="status">
          <div className="dentro">
            <b className="titulo">{teste.n}</b>
            {teste.ds.map((um, i) => {
              const nivel = nivelDe(teste, um);
              const soma = somaDe(teste, um);
              const preco = teste.combate || teste.esp ? 2 : 4;
              const coragem = nivel === 0 ? 2 : 1;
              const da = teste.dona;
              const podeMexer = !!da && nivel < 2 && !teste.sofreu;
              return (
                <div key={i} className={`umdado n${nivel}`}>
                  <span className="valor">{um.r}</span>
                  <div className="dentro">
                    <b>{NIVEIS[nivel]}</b>
                    <span className="fraco">
                      {um.regiao ? `${NOME_DA_REGIAO[um.regiao]}. ` : ''}
                      {soma ? `${um.r} + ${soma} = ${um.r + soma}. ` : ''}
                      {um.pago ? 'Com Coragem.' : ''}
                    </span>
                    {podeMexer && (
                      <span className="linha">
                        {!um.f && (
                          <button
                            className="espb largo"
                            title={`+1d4, e sofre ${preco} PE`}
                            onClick={() =>
                              um.regiao
                                ? (da.up('forcar', (antes) => acumula(antes, um.regiao!, preco)),
                                  muda(i, { f: dado(4) }, {}, ', forçado'))
                                : muda(i, { f: dado(4) }, { preco }, ', forçado')
                            }
                          >
                            Forçar +1d4 ({preco} PE)
                          </button>
                        )}
                        {contas(da.s).coragem >= coragem && (
                          <button
                            className="espb largo"
                            onClick={() => {
                              gasta(coragem);
                              muda(i, { pago: true }, {}, ', com Coragem');
                            }}
                          >
                            Comprar sucesso ({coragem} Coragem)
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            {teste.preco && teste.dona && (
              <div className="linha">
                <span>Forçar custou {teste.preco} PE. Onde?</span>
                {partesDe(teste.dona.s).map(({ k, curto }) => (
                  <button
                    key={k}
                    className="espb largo"
                    onClick={() => {
                      teste.dona?.up('forcar', (antes) => acumula(antes, k, teste.preco ?? 0));
                      setTeste({ ...teste, preco: 0 });
                    }}
                  >
                    {curto}
                  </button>
                ))}
              </div>
            )}
            {teste.fim && !teste.preco && (
              <div className="linha">
                {(teste.fim.disputa || nivelDe(teste, teste.ds[0]) >= 2) && (
                  <button
                    className="espb largo forte"
                    onClick={() => {
                      setTeste(null);
                      teste.fim?.faz();
                    }}
                  >
                    {teste.fim.disputa ? 'Venci a disputa' : 'Deu certo: aplicar'}
                  </button>
                )}
                <button className="espb largo" onClick={() => setTeste(null)}>
                  {teste.fim.disputa ? 'Perdi' : 'Não deu certo'}
                </button>
              </div>
            )}
            {teste.combate && (
              <FimDoCombate
                teste={teste}
                aoSofrer={() => setTeste({ ...teste, sofreu: true })}
                aoAcertar={() => setTeste(null)}
              />
            )}
          </div>
          <button className="x" aria-label="Fechar resultado" onClick={() => setTeste(null)}>
            ✕
          </button>
        </div>
      )}
    </Contexto.Provider>
  );
}

function FimDoCombate({
  teste,
  aoSofrer,
  aoAcertar,
}: {
  teste: Teste;
  aoSofrer: () => void;
  aoAcertar: () => void;
}) {
  const { protecao, pe } = saldo(teste);
  const total = pe.reduce((soma, cada) => soma + cada, 0);
  const { alvo } = teste;
  const [onde, setOnde] = useState('');
  const sofre = () =>
    teste.dona?.up('combate', (antes) => {
      const falhou = teste.ds.reduce(
        (ficha, um) =>
          um.regiao && nivelDe(teste, um) === 0 ? falhaNaRegiao(ficha, um.regiao) : ficha,
        antes,
      );
      // O que o equipamento não aguenta vai para a primeira região que falhou.
      const falha = teste.ds.find((_, i) => pe[i] > 0)?.regiao;
      if (onde) return acumula(falhou, onde as Destino, total, falha);
      return teste.ds.reduce(
        (ficha, { regiao }, i) => (regiao ? acumula(ficha, regiao, pe[i]) : ficha),
        falhou,
      );
    });
  /** O PE das falhas fica nas regiões, ou vai para o que a Persona carrega. */
  const itens = teste.dona && total > 0 && !teste.sofreu ? destinosDe(teste.dona.s).itens : [];
  const quemSofre = itens.length > 0 && (
    <select
      className="curto"
      aria-label="Quem sofre o PE das falhas"
      value={onde}
      onChange={(evento) => setOnde(evento.target.value)}
    >
      <option value="">nas regiões</option>
      {itens.map(({ k, nome, c, m }) => (
        <option key={k} value={k}>
          em {nome} {c}/{m}
        </option>
      ))}
    </select>
  );
  if (alvo) {
    return (
      <div className="linha">
        <span>
          Tira <b>{protecao}</b> de Proteção{total ? ` e você sofre ${total} PE` : ''}.
        </span>
        {quemSofre}
        <button
          className="espb largo forte"
          onClick={() => {
            if (total) sofre();
            aoAcertar();
            alvo.acerta(protecao);
          }}
        >
          {protecao ? `Acertar ${alvo.n}` : 'Aceitar a falha'}
        </button>
      </div>
    );
  }
  return (
    <div className="linha">
      <span>
        Tira <b>{protecao}</b> de Proteção do alvo.
      </span>
      {quemSofre}
      {total > 0 && !teste.sofreu && (
        <button
          className="espb largo forte"
          onClick={() => {
            sofre();
            aoSofrer();
          }}
        >
          Sofrer {total} PE das falhas
        </button>
      )}
      {teste.sofreu && <span className="fraco">PE marcado.</span>}
    </div>
  );
}
