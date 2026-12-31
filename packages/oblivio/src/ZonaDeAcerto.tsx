import { useState } from 'react';
import { faixas, NIVEIS, ZONAS } from './dados';
import { custoEmPa, dificuldade } from './automacao';
import { atira } from './itens';
import {
  armasNaMao,
  comDanoFeito,
  danoDoItem,
  PA_DO_ATAQUE,
  partesDe,
  somaDoDano,
  temHabilidade,
  temVoracidade,
  travaDaArma,
} from './regras';
import { useAcao } from './Vida';
import { useRolagem } from './Rolagem';
import type { Ficha, Parte } from './tipos';
import { Cartao, useFicha } from './ui';

export function ZonaDeAcerto() {
  const { s, up } = useFicha();
  const linhas = faixas(s.zona);
  return (
    <Cartao t="Zona de Acerto">
      <div className="z zona" role="group" aria-label="Zona de Acerto">
        {ZONAS.map(([chave, nome]) => (
          <button
            key={chave}
            className={`zb${s.zona === chave ? ' on' : ''}`}
            aria-pressed={s.zona === chave}
            onClick={() => up('zona', (antes) => ({ ...antes, zona: chave }))}
          >
            {nome}
          </button>
        ))}
      </div>
      <table className="ztab z">
        <tbody>
          {NIVEIS.map((nome, i) => (
            <tr key={nome}>
              <td>{nome}</td>
              <td>{linhas[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <TesteDeCombate />
      <div className="hint z">
        Toque num Conhecimento para rolar o 1d20 (+2 se especializado). Combate: 1d20 por região
        arriscada; Sucesso −1 Proteção (Extremo −2), Falha = PE na região.
      </div>
      <div className="hint z fraco">
        Forçar (após falhar, antes da consequência): +1d4 sofrendo 2 PE (Combate ou Conhec.
        especializado) ou 4 PE (não especializado).
      </div>
    </Cartao>
  );
}

const MAXIMO_ARRISCADO = 5;

/** As regiões que a Persona arrisca num Teste de Combate, e o +2. */
export function useArriscar(s: Ficha) {
  const [escolhidas, setEscolhidas] = useState<Parte[]>(['bdir', 'besq']);
  const [esp, setEsp] = useState(false);
  /** Com ela, a mesma região vai mais de uma vez, até 5 no total. */
  const outraVez = temHabilidade(s, 'Outra Vez');
  const partes = partesDe(s);
  const livres = partes.filter(({ c, m }) => !(m > 0 && c >= m)).map(({ k }) => k);
  const validas = escolhidas.filter((k) => livres.includes(k));
  const arriscadas = partes
    .flatMap(({ k }) => validas.filter((cada) => cada === k))
    .filter((k, i, todas) => outraVez || todas.indexOf(k) === i);
  const toca = (k: Parte) => {
    const tem = arriscadas.includes(k);
    const mais = outraVez ? arriscadas.length < MAXIMO_ARRISCADO : !tem;
    setEscolhidas(mais ? [...arriscadas, k] : arriscadas.filter((cada) => cada !== k));
  };
  const botoes = (
    <div className="linha" role="group" aria-label="Regiões a arriscar">
      {partes.map(({ k, nome, curto }) => {
        const vezes = arriscadas.filter((cada) => cada === k).length;
        return (
          <button
            key={k}
            className={`espb largo${vezes ? ' on' : ''}`}
            aria-pressed={vezes > 0}
            aria-label={`Arriscar: ${nome}`}
            disabled={!livres.includes(k)}
            onClick={() => toca(k)}
          >
            {curto}
            {vezes > 1 && ` ×${vezes}`}
          </button>
        );
      })}
      {outraVez && arriscadas.length > 0 && (
        <button className="espb largo" onClick={() => setEscolhidas([])}>
          Limpar
        </button>
      )}
      <button
        className={`espb largo${esp ? ' on' : ''}`}
        aria-pressed={esp}
        title="Soma 2 em cada dado"
        onClick={() => setEsp(!esp)}
      >
        +2
      </button>
    </div>
  );
  return { arriscadas, esp, botoes };
}

/** Escolhe a arma e as regiões, rola tudo de uma vez e rola o dano. */
function TesteDeCombate() {
  const ficha = useFicha();
  const { s, up } = ficha;
  const { combate, solta } = useRolagem();
  const acao = useAcao();
  const [qual, setQual] = useState(-1);
  const { arriscadas, esp, botoes } = useArriscar(s);
  const armas = armasNaMao(s);
  const arma = armas.find(({ i }) => i === qual);
  const { zona, por } = dificuldade(s, 'combate');
  const trava = arma && travaDaArma(arma.item, arriscadas.length);
  const dano = arma
    ? `${danoDoItem(arma.item)}+${somaDoDano(s, arma.item)}`
    : String(somaDoDano(s));
  const n = arma?.item.n ?? 'sem arma';
  return (
    <div className="z combate">
      <div className="sub">Teste de Combate</div>
      <div className="linha" role="group" aria-label="Arma">
        {[{ i: -1, n: 'Sem arma' }, ...armas.map(({ item, i }) => ({ i, n: item.n }))].map(
          (cada) => {
            const on = cada.i === (arma?.i ?? -1);
            return (
              <button
                key={cada.i}
                className={`espb largo${on ? ' on' : ''}`}
                aria-pressed={on}
                onClick={() => setQual(cada.i)}
              >
                {cada.n}
              </button>
            );
          },
        )}
      </div>
      {botoes}
      {por && (
        <p className="texto warn">
          {por}: a Zona vai para {ZONAS.find(([k]) => k === zona)?.[1]}.
        </p>
      )}
      {trava && <p className="texto warn">{trava}</p>}
      <div className="linha">
        <button
          className="tbtn forte"
          disabled={!arriscadas.length || !!trava}
          onClick={() => {
            if (acao('atacar', PA_DO_ATAQUE, (antes) => (arma ? atira(antes, arma.i) : antes))) {
              combate(arriscadas, esp, ficha);
            }
          }}
        >
          Rolar {arriscadas.length}d20{s.tensao ? ` (${custoEmPa(s, PA_DO_ATAQUE)} PA)` : ''}
        </button>
        <button
          className="tbtn"
          onClick={() => {
            solta(`Dano, ${n}`, dano);
            up('dano', comDanoFeito);
          }}
        >
          Dano {dano}
        </button>
      </div>
      {temVoracidade(s) && (
        <div className="fraco miudo">Voracidade: este primeiro dano já conta a Dor em dobro.</div>
      )}
      {!armas.length && (
        <div className="fraco miudo">Carregue uma arma, em Itens, para atacar com ela.</div>
      )}
    </div>
  );
}
