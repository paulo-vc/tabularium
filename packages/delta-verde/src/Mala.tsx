import type { Item } from './tipos';
import { useState } from 'react';
import { ITENS } from './equipamento';
import { existeEm } from './ocupacoes';
import { chaveDaEpoca, novoId } from './regras';
import { Busca, Campo, Janela, Numero, Texto, acha, useFicha } from './ui';

export function PorItem() {
  const { c, up, close, open } = useFicha();
  const [busca, setBusca] = useState('');
  return (
    <Janela
      t="Pôr item"
      w={680}
      foot={
        <button className="b mr-auto" onClick={() => open(<EditorDeItem />)}>
          Escrever um
        </button>
      }
    >
      <div className="mb-3">
        <Busca v={busca} on={setBusca} />
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {ITENS.filter((item) => existeEm(item[3], chaveDaEpoca(c.op)) && acha(busca, item[0])).map(
          ([nome, protecao, extra]) => (
            <button
              key={nome}
              className="opt"
              onClick={() => {
                up('item', (antes) => ({
                  ...antes,
                  itens: [
                    ...antes.itens,
                    {
                      id: novoId(),
                      n: nome,
                      x: extra,
                      pr: protecao,
                      eq: protecao > 0 && !antes.itens.some((item) => item.eq),
                      q: 1,
                    },
                  ],
                }));
                close();
              }}
            >
              <span>
                <b>{nome}</b>
                <span className="block dim2 text-[.9rem]">
                  {[protecao && `proteção ${protecao}`, extra].filter(Boolean).join(', ')}
                </span>
              </span>
            </button>
          ),
        )}
      </div>
    </Janela>
  );
}

export function EditorDeItem({ i }: { i?: Item }) {
  const { up, close } = useFicha();
  const [item, setItem] = useState<Item>(
    i ?? { id: novoId(), n: '', x: '', pr: 0, eq: false, q: 1 },
  );
  const muda = (parte: Partial<Item>) => setItem({ ...item, ...parte });
  return (
    <Janela
      t={i ? 'Editar item' : 'Escrever item'}
      w={480}
      foot={
        <>
          {i && (
            <button
              className="b g mr-auto"
              onClick={() => {
                up('item', (antes) => ({
                  ...antes,
                  itens: antes.itens.filter((item) => item.id !== i.id),
                }));
                close();
              }}
            >
              Tirar
            </button>
          )}
          <button
            className="b p"
            disabled={!item.n.trim()}
            onClick={() => {
              up('item', (antes) => ({
                ...antes,
                itens: i
                  ? antes.itens.map((item2) => (item2.id === i.id ? item : item2))
                  : [...antes.itens, item],
              }));
              close();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_100px] gap-2">
        <Campo l="Nome">
          <Texto v={item.n} on={(valor) => muda({ n: valor })} />
        </Campo>
        <Campo l="Proteção">
          <Numero v={item.pr} max={30} on={(valor) => muda({ pr: valor })} />
        </Campo>
        <Campo l="Anotação" className="col-span-2">
          <Texto area rows={2} v={item.x} on={(valor) => muda({ x: valor })} />
        </Campo>
      </div>
    </Janela>
  );
}
