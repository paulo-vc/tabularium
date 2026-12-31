import type { Chave } from './tipos';
import { useState } from 'react';
import { useRolagem } from './Rolagem';
import { DESENHO_DA_CARACTERISTICA } from './imagens';
import { CARACTERISTICAS } from './pericias';
import { niveis } from './regras';
import { SOBRE_CARACTERISTICAS } from './textos';
import { Janela, Numero, Traco, useFicha } from './ui';

export const Desenho = ({ k }: { k: Chave }) => (
  <img
    className="ati"
    src={DESENHO_DA_CARACTERISTICA[k]}
    alt=""
    width={56}
    height={56}
    draggable={false}
  />
);

function SobreCaracteristica({ k, n, v }: { k: Chave; n: string; v: number }) {
  const { close } = useFicha();
  const { teste } = useRolagem();
  const [resumo, quando, naFicha] = SOBRE_CARACTERISTICAS[k];
  return (
    <Janela
      t={n}
      w={460}
      foot={
        <button
          className="b p"
          onClick={() => {
            close();
            teste({ n: n, k: v });
          }}
        >
          {'Rolar '}
          {v}
        </button>
      }
    >
      <div className="flex gap-4 items-start">
        <Desenho k={k} />
        <div className="grid gap-2">
          <p>{resumo}</p>
          <p>
            <b>Quando rolar.</b> {quando}
          </p>
          <p>
            <b>Na ficha.</b> {naFicha}
          </p>
        </div>
      </div>
    </Janela>
  );
}

export function Caracteristicas() {
  const { s, c, up, open } = useFicha();
  const { teste } = useRolagem();
  const [editando, setEditando] = useState(false);
  const extra = c.dx;
  return (
    <section className="grid gap-[5px]">
      <div className="ats">
        {CARACTERISTICAS.map(([chave, sigla, nome]) => {
          const [valor, bom, extremo] = niveis(s.a[chave]);
          if (editando) {
            return (
              <label key={chave} className="at ed">
                <span>{sigla}</span>
                <Desenho k={chave} />
                <Numero
                  v={valor}
                  max={999}
                  aria-label={nome}
                  on={(valor) =>
                    up('atributos', (antes) => ({ ...antes, a: { ...antes.a, [chave]: valor } }))
                  }
                />
              </label>
            );
          } else {
            return (
              <div key={chave} className="atw">
                <button
                  className="at"
                  title={`Rolar ${nome}`}
                  aria-label={`Rolar ${nome}, ${valor}`}
                  onClick={() => teste({ n: nome, k: valor })}
                >
                  <span>{sigla}</span>
                  <Desenho k={chave} />
                  <b>{valor}</b>
                  <i title="Bom">{bom}</i>
                  <i title="Extremo">{extremo}</i>
                </button>
                <button
                  className="inf"
                  aria-label={`O que é ${nome}`}
                  onClick={() => open(<SobreCaracteristica k={chave} n={nome} v={valor} />)}
                >
                  <Traco n="info" s={15} />
                </button>
              </div>
            );
          }
        })}
      </div>
      <div className="der">
        <button
          title="Rolar Esquivar"
          onClick={() =>
            c.P.Esquivar && teste({ n: 'Esquivar', k: c.P.Esquivar.t, per: 'Esquivar' })
          }
        >
          Esquivar<b>{c.P.Esquivar?.t}</b>
        </button>
        <span>
          Movimento<b>{c.mov}</b>
        </span>
        <span>
          Dano extra<b>{extra}</b>
        </span>
        <span>
          Corpo<b>{c.corpo}</b>
        </span>
        <button
          className={editando ? 'sel' : ''}
          aria-label={editando ? 'Terminar' : 'Editar atributos'}
          onClick={() => setEditando(!editando)}
        >
          {editando ? (
            'Pronto'
          ) : (
            <>
              <Traco n="lapis" s={15} />
              Editar
            </>
          )}
        </button>
      </div>
    </section>
  );
}
