import type { ReactNode } from 'react';
import type { Alvo, Resultado, Rolada } from './tipos';
import type { Rolagem as DaMesa } from './tipos';
import { createContext, useContext, useEffect, useState } from 'react';
import { NOMES_DO_NIVEL, faixasDoTeste, nivelDeSucesso, rolaD100, rolaFormula } from './dados';
import { BotaoIcone, Niveis, useFicha } from './ui';

interface DaRolagem {
  teste: (alvo: Alvo) => void;
  /** Rola uma fórmula e devolve o total. */
  solta: (nome: string, formula: string) => number;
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
  const marca = (alvo: Alvo) => {
    const { per } = alvo;
    if (per && !['Nível de Crédito', 'Mythos de Cthulhu'].includes(per)) {
      up('marca', (antes) => ({
        ...antes,
        sk: { ...antes.sk, [per]: { ...(antes.sk[per] ?? { o: 0, p: 0, x: 0 }), m: 1 } },
      }));
    }
  };
  const teste = (alvo: Alvo, forcado = false) => {
    const dados = s.trm.some((trauma) => trauma.on) && !alvo.livre ? Math.max(-2, bp - 1) : bp;
    const teste = rolaD100(alvo.k, dados);
    setMostra({
      id: ++contador,
      t: alvo,
      r: teste.r,
      ds: teste.d,
      bp: dados,
      forc: forcado,
      gs: 0,
    });
    avisa?.({
      titulo: [
        `${alvo.n} ${alvo.k}: ${NOMES_DO_NIVEL[Math.min(4, teste.n)].toLowerCase()}`,
        dados && `${Math.abs(dados)} de ${dados > 0 ? 'bônus' : 'penalidade'}`,
        forcado && 'forçado',
      ]
        .filter(Boolean)
        .join(', '),
      dados: [{ faces: 100, valor: teste.r }],
      soma: 0,
    });
    setBp(0);
    if (teste.n >= 2 && (!alvo.df || !(teste.r >= alvo.df))) {
      marca(alvo);
    }
    alvo.fim?.(teste.n, teste.r);
  };
  const conta = (titulo: string, { t, ds }: Rolada) =>
    avisa?.({
      titulo,
      dados: ds,
      soma: t - ds.reduce((soma, { valor }) => soma + valor, 0),
    });
  const solta = (nome: string, formula: string) => {
    const rolagem = rolaFormula(formula, c.dx);
    conta(nome, rolagem);
    setMostra({ id: ++contador, t: { n: nome, k: 0 }, r: 0, ds: [], bp: 0, gs: 0, sol: rolagem });
    return rolagem.t;
  };
  const aberta = !!mostra;
  useEffect(() => {
    if (!aberta) {
      return;
    }
    const fecha = (evento: MouseEvent) => {
      if (!(evento.target as Element | null)?.closest('.rc')) {
        setMostra(null);
      }
    };
    document.addEventListener('click', fecha, true);
    return () => document.removeEventListener('click', fecha, true);
  }, [aberta]);
  let corpo = null;
  if (mostra?.sol) {
    corpo = (
      <>
        <div className="num">{mostra.sol.t}</div>
        <div className="flex-1 min-w-0">
          <b>{mostra.t.n}</b>
          <p className="dim text-[.9rem]">{mostra.sol.x}</p>
        </div>
      </>
    );
  } else if (mostra) {
    const saiu = mostra.r - mostra.gs;
    const nivel = mostra.gs
      ? Math.max(1, nivelDeSucesso(Math.max(2, saiu), mostra.t.k))
      : nivelDeSucesso(saiu, mostra.t.k);
    const travou = !!mostra.t.df && mostra.r >= mostra.t.df;
    const nivelSemSorte = nivelDeSucesso(mostra.r, mostra.t.k);
    const comSorte =
      nivel < 4 && nivelSemSorte > 0 && nivelSemSorte < 5
        ? (
            [
              [2, mostra.t.k, 'passar'],
              [3, Math.floor(mostra.t.k / 2), 'bom'],
              [4, Math.floor(mostra.t.k / 5), 'extremo'],
            ] as const
          ).filter(
            ([chave, nome]) =>
              chave > nivel && nome > 1 && saiu - nome > 0 && saiu - nome <= s.sorte,
          )
        : [];
    const dano = mostra.t.dano;
    const rolaDano = (formula: string, alcance: string) => {
      const extremo = nivel >= 4 && c.P[Object.keys(c.P)[0]] !== undefined;
      const comExtra = /DX/.test(formula);
      let rolagem = rolaFormula(formula, c.dx);
      if (extremo && (comExtra || dano?.im)) {
        const rolagem2 = rolaFormula(formula, c.dx, true);
        rolagem = dano?.im
          ? (() => {
              const rolagem = rolaFormula(formula.replace(/\+DX(\/2)?/, ''));
              return {
                t: rolagem2.t + rolagem.t,
                x: `máximo ${rolagem2.t} + ${rolagem.x}`,
                ds: rolagem.ds,
              };
            })()
          : { t: rolagem2.t, x: 'máximo da arma e do dano extra', ds: [] };
      }
      conta(`Dano, ${mostra.t.n}`, rolagem);
      setMostra({ ...mostra, dn: { ...rolagem, q: alcance } });
    };
    corpo = (
      <>
        <div className={`num g${nivel}`}>{saiu}</div>
        <div className="flex-1 min-w-0">
          <b>
            {mostra.t.n}
            {mostra.t.k ? `, ${mostra.t.k}` : ''}
            {mostra.forc ? ', forçado' : ''}
          </b>
          <p className={`gr g${nivel}`}>{travou ? 'A arma travou' : NOMES_DO_NIVEL[nivel]}</p>
          {!travou && <Niveis l={faixasDoTeste(mostra.t.k)} i={Math.min(4, nivel)} />}
          {(mostra.ds.length > 1 || mostra.gs > 0) && (
            <p className="dim text-[.86rem]">
              {mostra.ds.length > 1
                ? `Saiu ${mostra.ds.join(' e ')}, com dado de ${mostra.bp > 0 ? 'bônus' : 'penalidade'}. `
                : ''}
              {mostra.gs ? `Era ${mostra.r}, menos ${mostra.gs} de Sorte.` : ''}
            </p>
          )}
          {mostra.dn && (
            <p className="mt-1">
              <b className="text-[1.15rem]">{mostra.dn.t}</b>
              {' de dano'}
              {mostra.dn.q ? `, ${mostra.dn.q}` : ''}
              {'. '}
              <span className="dim">{mostra.dn.x}</span>
            </p>
          )}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {dano &&
              nivel >= 2 &&
              !travou &&
              !mostra.dn &&
              dano.f
                .split('/')
                .reduce<string[]>(
                  (soma, item, i, todas) =>
                    /^2$/.test(item) && i
                      ? [...soma.slice(0, -1), `${todas[i - 1]}/2`]
                      : [...soma, item],
                  [],
                )
                .map((item, i, todas) => (
                  <button
                    key={i}
                    className="b s p"
                    onClick={() =>
                      rolaDano(item, todas.length > 1 ? ['perto', 'médio', 'longe'][i] : '')
                    }
                  >
                    Dano{todas.length > 1 ? ` ${['perto', 'médio', 'longe'][i]}` : ''}
                  </button>
                ))}
            {nivel === 1 && !mostra.forc && !mostra.gs && !mostra.t.livre && !dano && (
              <button className="b s" onClick={() => teste(mostra.t, true)}>
                Forçar
              </button>
            )}
            {s.op.gs &&
              !mostra.forc &&
              !mostra.t.livre &&
              comSorte.map(([chave, nome, extra]) => (
                <button
                  key={chave}
                  className="b s"
                  onClick={() => {
                    const gasto = saiu - nome;
                    up('Sorte', (antes) => ({ ...antes, sorte: antes.sorte - gasto }));
                    setMostra({ ...mostra, gs: mostra.gs + gasto });
                  }}
                >
                  {saiu - nome}
                  {' de Sorte para '}
                  {extra}
                </button>
              ))}
          </div>
        </div>
      </>
    );
  }
  return (
    <ContextoDaRolagem.Provider value={{ teste: (alvo) => teste(alvo), solta, bp, setBp }}>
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
    <div className="bp" role="group" aria-label="Dado de bônus ou penalidade">
      {[-2, -1, 0, 1, 2].map((item) => (
        <button
          key={item}
          className={bp === item ? 'on' : ''}
          aria-pressed={bp === item}
          title={
            item
              ? `${Math.abs(item)} dado${Math.abs(item) > 1 ? 's' : ''} de ${item > 0 ? 'bônus' : 'penalidade'}`
              : 'Teste normal'
          }
          onClick={() => setBp(item)}
        >
          {item > 0 ? `+${item}` : item || 'normal'}
        </button>
      ))}
    </div>
  );
}
