/* A folha: as três colunas da página original. */
import { useState, type ReactNode } from 'react';
import { AcoesEHabilidades, UsosDeCoragem } from './Acoes';
import { AtributosEAspectos } from './Atributos';
import { Conhecimentos } from './Conhecimentos';
import { Corpo } from './Corpo';
import { Mazelas } from './Mazelas';
import { Mochila } from './Mochila';
import { Persona } from './Persona';
import { TelaDePapeis } from './TelaDePapeis';
import { Area, Campo, Cartao, Faixa, useFicha } from './ui';
import { ZonaDeAcerto } from './ZonaDeAcerto';

const ABAS = [
  ['con', 'Conhec.'],
  ['inv', 'Itens'],
  ['pap', 'Papéis'],
  ['maz', 'Mazelas'],
  ['not', 'Notas'],
] as const;

/** No celular a folha vira partes, com uma barra embaixo. Cada pedaço diz em qual aparece. */
export const PARTES = [
  ['palco', 'Palco', 'eq_lamina_longa'],
  ['ficha', 'Ficha', 'ic_diario'],
  ['estresse', 'Estresse', 'atr_carne'],
  ['acoes', 'Ações', 'atr_prontidao'],
  ['testes', 'Testes', 'con_duelo'],
  ['itens', 'Itens', 'eq_utensilio'],
  ['mais', 'Mais', 'ic_grimorio'],
] as const;
export type ParteDaFolha = (typeof PARTES)[number][0];
/** A aba do último cartão que cada parte abre. */
const ABA_DA_PARTE: Partial<Record<string, string>> = { testes: 'con', itens: 'inv' };
const DO_MAIS = ['pap', 'maz', 'not'];

export function Folha({
  notas,
  parte,
  aoIr,
}: {
  notas?: ReactNode;
  parte?: ParteDaFolha;
  aoIr?: (parte: ParteDaFolha) => void;
}) {
  const { s, up } = useFicha();
  const [escolhida, setEscolhida] = useState<string>('con');
  const aba =
    ABA_DA_PARTE[parte ?? ''] ??
    (parte === 'mais' && !DO_MAIS.includes(escolhida) ? 'maz' : escolhida);
  const setAba = (qual: string) => {
    setEscolhida(qual);
    if (parte && ABA_DA_PARTE[parte]) aoIr?.('ficha');
  };
  return (
    <div className="wrap">
      <div className="col">
        <div data-p="ficha">
          <Persona />
          <Faixa
            palavras={['Sobreviva ao Festival', 'ESCURIDÃO', 'Oblívio', 'Não olhe para trás']}
          />
        </div>
        <div data-p="acoes">
          <AcoesEHabilidades />
          <UsosDeCoragem />
        </div>
      </div>
      <div className="col">
        <div data-p="ficha">
          <AtributosEAspectos />
        </div>
        <div data-p="estresse">
          <Faixa
            palavras={['A carne lembra', 'HÁ FOME NO SILÊNCIO', 'Conte seus dedos', 'ESCURIDÃO']}
          />
          <Corpo />
        </div>
      </div>
      <div className="col">
        <div data-p="testes">
          <ZonaDeAcerto />
          <Faixa
            palavras={['Nada é sagrado', 'O MEDO É COMBUSTÍVEL', 'Oblívio', 'A noite tem dentes']}
          />
        </div>
        <div data-p="testes itens mais">
          <Cartao>
            <nav className="z tabs" aria-label="Partes">
              {ABAS.map(([chave, nome]) => (
                <button
                  key={chave}
                  data-aba={chave}
                  className={aba === chave ? 'on' : ''}
                  aria-current={aba === chave}
                  onClick={() => setAba(chave)}
                >
                  {nome}
                </button>
              ))}
            </nav>
            <div className="z">
              {aba === 'con' ? (
                <Conhecimentos />
              ) : aba === 'inv' ? (
                <Mochila />
              ) : aba === 'pap' ? (
                <TelaDePapeis />
              ) : aba === 'maz' ? (
                <Mazelas />
              ) : (
                <>
                  <Campo l="História / Descrição">
                    <Area
                      style={{ minHeight: 80 }}
                      v={s.descricao}
                      on={(descricao) => up('campo desc', (antes) => ({ ...antes, descricao }))}
                    />
                  </Campo>
                  <Campo l="Anotações">
                    <Area
                      style={{ minHeight: 80 }}
                      v={s.notas}
                      on={(texto) => up('campo notas', (antes) => ({ ...antes, notas: texto }))}
                    />
                  </Campo>
                  {notas}
                </>
              )}
            </div>
          </Cartao>
        </div>
      </div>
    </div>
  );
}

/** O selo do fim da página, com as iniciais. */
export function Selo({ nome }: { nome: string }) {
  const [a, b] = nome.trim().split(/\s+/);
  return (
    <footer className="sealwrap">
      <svg className="sealsvg" viewBox="0 0 260 112" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
          <path d="M132 60 L72 60 M132 68 L60 68 M132 76 L76 76" />
          <path d="M128 60 L188 60 M128 68 L200 68 M128 76 L184 76" />
          <path d="M44 54 l13 16 -13 16 M53 54 l13 16 -13 16" />
          <path d="M216 54 l-13 16 13 16 M207 54 l-13 16 13 16" />
          <path d="M130 18 L164 80 L96 80 Z" />
          <path d="M130 34 L150 74 L110 74 Z" />
        </g>
        <text
          x="130"
          y="64"
          textAnchor="middle"
          dominantBaseline="middle"
          className="sealini"
          fill="currentColor"
        >
          {a ? `${a.charAt(0)}${b?.charAt(0) ?? ''}`.toUpperCase() : 'OB'}
        </text>
      </svg>
      <div className="sealtag">· Oblívio RPG ·</div>
    </footer>
  );
}
