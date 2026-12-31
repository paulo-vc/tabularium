import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  EXTREMO,
  SUCESSO,
  dado,
  faixasDoTeste,
  nivelDoTeste,
  rolaFormula,
  rolaLetalidade,
} from './dados';
import { ANTINATURAL } from './pericias';
import { SEM_PONTOS } from './regras';
import type { Alvo, Resultado, Rolada, Rolagem as DaMesa } from './tipos';
import { BotaoIcone, Niveis, useFicha } from './ui';

interface DaRolagem {
  teste: (alvo: Alvo) => void;
  /** Rola uma fórmula e devolve o total. */
  solta: (nome: string, formula: string) => number;
  /** Rola a letalidade de uma arma. */
  mata: (nome: string, letalidade: number, protecao?: number) => void;
  bp: number;
  setBp: (bonus: number) => void;
}

const ContextoDaRolagem = createContext<DaRolagem | null>(null);

export const useRolagem = () => {
  const daRolagem = useContext(ContextoDaRolagem);
  if (!daRolagem) throw new Error('Fora da ficha');
  return daRolagem;
};

let contador = 0;

const comSinal = (valor: number) => `${valor > 0 ? '+' : '−'}${Math.abs(valor)}`;
const doisDados = (saiu: number) => [
  { faces: 10, valor: Math.floor((saiu % 100) / 10) || 10 },
  { faces: 10, valor: saiu % 10 || 10 },
];

/** `avisa` leva cada rolagem para a mesa do app. */
export function Rolagem({
  children,
  avisa,
}: {
  children: ReactNode;
  avisa?: ((rolagem: DaMesa) => void) | undefined;
}) {
  const { s, c, up } = useFicha();
  const [mostra, setMostra] = useState<Resultado | null>(null);
  const [bp, setBp] = useState(0);
  const dobras = s.rol === 'd';
  const nomeDoNivel = (nivel: number, valor: number) =>
    faixasDoTeste(valor, dobras).find(([dele]) => dele === nivel)?.[1] ?? '';

  const teste = (alvo: Alvo) => {
    const ajuste = alvo.puro ? 0 : bp + (c.baixo && !alvo.livre ? -20 : 0);
    const valor = Math.max(0, Math.min(99, alvo.k + ajuste));
    const saiu = dado(100);
    const nivel = nivelDoTeste(saiu, valor, dobras);
    setMostra({ id: ++contador, t: alvo, r: saiu, k: valor, m: ajuste });
    avisa?.({
      titulo: [
        `${alvo.n} ${valor}: ${nomeDoNivel(nivel, valor).toLowerCase()}`,
        ajuste && `com ${comSinal(ajuste)}`,
      ]
        .filter(Boolean)
        .join(', '),
      dados: [{ faces: 100, valor: saiu }],
      soma: 0,
    });
    if (!alvo.puro) setBp(0);
    const { per } = alvo;
    if (per && nivel < SUCESSO && per !== ANTINATURAL) {
      up('marca', (antes) => ({
        ...antes,
        sk: { ...antes.sk, [per]: { ...(antes.sk[per] ?? SEM_PONTOS), m: 1 } },
      }));
    }
    alvo.fim?.(nivel, saiu);
  };
  const conta = (titulo: string, { t, ds }: Rolada) =>
    avisa?.({ titulo, dados: ds, soma: t - ds.reduce((soma, { valor }) => soma + valor, 0) });
  const solta = (nome: string, formula: string) => {
    const rolagem = rolaFormula(formula, c.dx);
    conta(nome, rolagem);
    setMostra({ id: ++contador, t: { n: nome, k: 0 }, r: 0, k: 0, m: 0, sol: rolagem });
    return rolagem.t;
  };
  const letalidade = (nome: string, valor: number, protecao = 0) => {
    const rolagem = rolaLetalidade(valor, protecao);
    avisa?.({
      titulo: `Letalidade ${valor}, ${nome}: ${rolagem.morre ? 'morre na hora' : `${rolagem.dano} de dano`}`,
      dados: rolagem.morre ? [{ faces: 100, valor: rolagem.r }] : doisDados(rolagem.r),
      soma: rolagem.morre ? 0 : -protecao,
    });
    return rolagem;
  };
  const mata = (nome: string, valor: number, protecao = 0) => {
    const { r, morre, dano } = letalidade(nome, valor, protecao);
    const fim = morre ? 'O alvo morre na hora.' : `Os dois dados somados dão ${dano} de dano.`;
    setMostra({
      id: ++contador,
      t: { n: nome, k: 0 },
      r: 0,
      k: 0,
      m: 0,
      sol: { t: morre ? 'Morto' : dano, x: `Letalidade ${valor}, tirou ${r}. ${fim}` },
    });
  };
  const aberta = !!mostra;
  useEffect(() => {
    if (!aberta) return;
    const fecha = (evento: MouseEvent) => {
      if (!(evento.target as Element | null)?.closest('.rc')) setMostra(null);
    };
    document.addEventListener('click', fecha, true);
    return () => document.removeEventListener('click', fecha, true);
  }, [aberta]);

  let corpo = null;
  if (mostra?.sol) {
    corpo = (
      <>
        <div
          className="num"
          style={typeof mostra.sol.t == 'string' ? { fontSize: '1.5rem' } : undefined}
        >
          {mostra.sol.t}
        </div>
        <div className="flex-1 min-w-0">
          <b>{mostra.t.n}</b>
          <p className="dim text-[.9rem]">{mostra.sol.x}</p>
        </div>
      </>
    );
  } else if (mostra) {
    const nivel = nivelDoTeste(mostra.r, mostra.k, dobras);
    const faixas = faixasDoTeste(mostra.k, dobras);
    const { dano, per } = mostra.t;
    const dobro = nivel === EXTREMO;
    const rolaDano = (formula: string) => {
      const rolagem = rolaFormula(formula, c.dx);
      const t = dobro ? rolagem.t * 2 : rolagem.t;
      conta(`Dano, ${mostra.t.n}${dobro ? ', dobrado' : ''}`, { ...rolagem, t });
      setMostra({
        ...mostra,
        dn: { t, x: dobro ? `${rolagem.x}, dobrado` : rolagem.x, morre: false },
      });
    };
    const rolaMorte = (valor: number) => {
      const rolagem = letalidade(mostra.t.n, valor);
      setMostra({
        ...mostra,
        dn: {
          t: dobro ? rolagem.dano * 2 : rolagem.dano,
          x: `Letalidade ${valor}, tirou ${rolagem.r}`,
          morre: rolagem.morre,
        },
      });
    };
    const falhou = !!per && nivel < SUCESSO && per !== ANTINATURAL;
    const temDado = !!dano && /\d/.test(dano.f);
    corpo = (
      <>
        <div className={`num g${nivel}`}>
          {mostra.r === 100 ? '00' : String(mostra.r).padStart(2, '0')}
        </div>
        <div className="flex-1 min-w-0">
          <b>
            {mostra.t.n}, {mostra.k}
          </b>
          <p className={`gr g${nivel}`}>{nomeDoNivel(nivel, mostra.k)}</p>
          <Niveis
            l={faixas.map(([, nome, faixa]) => [nome, faixa])}
            i={faixas.findIndex(([dele]) => dele === nivel)}
          />
          {(mostra.m !== 0 || falhou) && (
            <p className="dim text-[.86rem]">
              {mostra.m ? `Com ${comSinal(mostra.m)}. ` : ''}
              {falhou ? 'Marquei para evoluir.' : ''}
            </p>
          )}
          {mostra.dn && (
            <p className="mt-1">
              {mostra.dn.morre ? (
                <b>O alvo morre na hora</b>
              ) : (
                <>
                  <b className="text-[1.15rem]">{mostra.dn.t}</b>
                  {' de dano'}
                </>
              )}
              {'. '}
              <span className="dim">{mostra.dn.x}</span>
            </p>
          )}
          {dano && nivel >= SUCESSO && !mostra.dn && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {temDado && (
                <button className="b s p" onClick={() => rolaDano(dano.f)}>
                  Dano
                </button>
              )}
              {dano.le > 0 && (
                <button className="b s" onClick={() => rolaMorte(dobro ? dano.le * 2 : dano.le)}>
                  {'Letalidade '}
                  {dobro ? dano.le * 2 : dano.le}
                </button>
              )}
              {!temDado && dano.f && <span className="tg">{dano.f}</span>}
            </div>
          )}
        </div>
      </>
    );
  }
  return (
    <ContextoDaRolagem.Provider value={{ teste, solta, mata, bp, setBp }}>
      {children}
      {mostra && (
        <div key={mostra.id} className="rc" role="status">
          {corpo}
          <span className="self-start -mt-1 -mr-1">
            <BotaoIcone n="x" t="Fechar resultado" on={() => setMostra(null)} />
          </span>
        </div>
      )}
    </ContextoDaRolagem.Provider>
  );
}

export function Bonus() {
  const { bp, setBp } = useRolagem();
  return (
    <div className="bp" role="group" aria-label="Situação do teste">
      {[-40, -20, 0, 20, 40].map((item) => (
        <button
          key={item}
          className={bp === item ? 'on' : ''}
          aria-pressed={bp === item}
          onClick={() => setBp(item)}
        >
          {item ? comSinal(item) : 'normal'}
        </button>
      ))}
    </div>
  );
}
