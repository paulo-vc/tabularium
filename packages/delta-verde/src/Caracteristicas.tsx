import type { Chave } from './tipos';
import { useState } from 'react';
import { useRolagem } from './Rolagem';
import { DESENHO_DA_CARACTERISTICA } from './imagens';
import { CARACTERISTICAS } from './pericias';
import { SOBRE_CARACTERISTICAS } from './textos';
import { Janela, Numero, Texto, Traco, useFicha } from './ui';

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
  return (
    <section className="grid gap-[5px]">
      <div className="ats dg">
        {CARACTERISTICAS.map(([chave, , nome, pouco, muito]) => {
          const valor = s.a[chave];
          const bom = s.dt[chave] || (valor >= 13 ? muito : valor <= 8 ? pouco : '');
          if (editando) {
            return (
              <div key={chave} className="at ed">
                <span>{nome}</span>
                <Desenho k={chave} />
                <Numero
                  v={valor}
                  min={1}
                  max={99}
                  aria-label={nome}
                  on={(valor) =>
                    up('atributos', (antes) => ({
                      ...antes,
                      a: { ...antes.a, [chave]: valor },
                      lac:
                        chave === 'car'
                          ? antes.lac.map((item) => ({
                              ...item,
                              v: Math.max(0, item.v + valor - antes.a.car),
                            }))
                          : antes.lac,
                    }))
                  }
                />
                <Texto
                  aria-label={`Traço de ${nome}`}
                  placeholder="Traço"
                  className="trc"
                  v={s.dt[chave] ?? ''}
                  on={(valor) =>
                    up('campo traço', (antes) => ({
                      ...antes,
                      dt: { ...antes.dt, [chave]: valor },
                    }))
                  }
                />
              </div>
            );
          } else {
            return (
              <div key={chave} className="atw">
                <button
                  className="at dg"
                  aria-label={`Rolar ${nome}, ${valor * 5}`}
                  onClick={() => teste({ n: nome, k: valor * 5 })}
                >
                  <span>{nome}</span>
                  <Desenho k={chave} />
                  <b>{valor}</b>
                  <i>
                    {valor * 5}
                    <small>%</small>
                  </i>
                  <em>{bom}</em>
                </button>
                <button
                  className="inf"
                  aria-label={`O que é ${nome}`}
                  onClick={() => open(<SobreCaracteristica k={chave} n={nome} v={valor * 5} />)}
                >
                  <Traco n="info" s={15} />
                </button>
              </div>
            );
          }
        })}
      </div>
      <div className="der dg">
        <button onClick={() => teste({ n: 'Esquiva', k: c.P.Esquiva.t, per: 'Esquiva' })}>
          Esquiva<b>{c.P.Esquiva.t}</b>
        </button>
        <button onClick={() => teste({ n: 'Alerta', k: c.P.Alerta.t, per: 'Alerta' })}>
          Alerta<b>{c.P.Alerta.t}</b>
        </button>
        <button onClick={() => teste({ n: 'Sorte', k: 50, livre: true })}>
          Sorte<b>50</b>
        </button>
        <span>
          Dano extra<b>{c.dx}</b>
        </span>
        <span>
          Proteção<b>{c.prot}</b>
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
