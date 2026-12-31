import type { ReactNode } from 'react';
import { ATRIBUTOS } from './regras';
import { Cartao, Desenho, Numero, useFicha } from './ui';

const Aspecto = ({
  img,
  n,
  cor,
  children,
}: {
  img: string;
  n: string;
  cor: string;
  children: ReactNode;
}) => (
  <div className="asp">
    <span className="aspl">
      <Desenho n={img} className="aicon" />
      <span className="nm" style={{ color: cor }}>
        {n}
      </span>
    </span>
    <span className="vl">{children}</span>
  </div>
);

export function AtributosEAspectos() {
  const { s, c, up } = useFicha();
  return (
    <Cartao t="Atributos & Aspectos" className="primeiro">
      <div className="z grid g2" style={{ gap: 7 }}>
        <div className="grid" style={{ gap: 6 }}>
          {ATRIBUTOS.map(([chave, nome, curto, cor, img]) => (
            <div key={chave} className="attr">
              <Desenho n={img} className="aicon" />
              <span className="nm" style={{ color: cor }}>
                {curto}
              </span>
              <Numero
                aria-label={nome}
                v={s[chave]}
                max={20}
                on={(valor) => up(`campo ${chave}`, (antes) => ({ ...antes, [chave]: valor }))}
              />
            </div>
          ))}
        </div>
        <div className="grid" style={{ gap: 6 }}>
          <Aspecto img="asp_folego" n="Fôlego" cor="#e09a4a">
            {c.folego}
          </Aspecto>
          <Aspecto img="asp_dor" n="Dor" cor="#d7463e">
            {c.dor}
          </Aspecto>
          <Aspecto img="asp_coragem" n="Coragem" cor="#45c255">
            <Numero
              className="aspin"
              aria-label="Coragem"
              v={c.coragem}
              on={(corOv) => up('campo cor', (antes) => ({ ...antes, corOv }))}
            />
            <button
              className="aspre"
              title={`Voltar a ${c.coragemBase}`}
              aria-label="Coragem: voltar ao valor da conta"
              onClick={() => up('cor', (antes) => ({ ...antes, corOv: null }))}
            >
              ↻
            </button>
          </Aspecto>
          <Aspecto img="asp_protecao" n="Prot." cor="#9a52d7">
            {c.protecao}
            <Numero
              className="bonusprot"
              aria-label="Outro bônus de Proteção"
              title={`Já conta +${c.doEquipamento} do equipamento. Aqui vai outro bônus.`}
              min={-20}
              v={s.protbonus}
              on={(protbonus) => up('campo prot', (antes) => ({ ...antes, protbonus }))}
            />
          </Aspecto>
          <Aspecto img="asp_velocidade" n="Veloc." cor="#4a74d7">
            <Numero
              className="aspin"
              aria-label="Velocidade"
              v={c.velocidade}
              on={(velOv) => up('campo vel', (antes) => ({ ...antes, velOv }))}
            />
            <button
              className="aspre"
              title={`Voltar a ${c.velocidadeBase}`}
              aria-label="Velocidade: voltar ao valor da conta"
              onClick={() => up('vel', (antes) => ({ ...antes, velOv: null }))}
            >
              ↻
            </button>
          </Aspecto>
        </div>
      </div>
      <div className="hint z">
        Distribuídos:{' '}
        <span className={c.pontos === c.pontosTotais ? 'badge' : 'warn'}>{c.pontos}</span> /{' '}
        {c.pontosTotais}
      </div>
    </Cartao>
  );
}
