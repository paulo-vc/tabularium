import type { Item, Ficha } from './tipos';
import { useState } from 'react';
import { useRolagem } from './Rolagem';
import { itensDaEpoca } from './equipamento';
import { CREDITO, nomeNaEpoca } from './pericias';
import { emDinheiro, novoId } from './regras';
import { BotaoIcone, Busca, Campo, Janela, Numero, Painel, Texto, acha, useFicha } from './ui';

export function Mala() {
  const { s, c, up, open } = useFicha();
  const { solta } = useRolagem();
  const muda = (id: string, parte: Partial<Item>) =>
    up('item', (antes) => ({
      ...antes,
      itens: antes.itens.map((item) => (item.id === id ? { ...item, ...parte } : item)),
    }));
  const dinheiro = (chave: 'cx' | 'pa' | 'gd', nome: string, calculado: number) => (
    <Campo l={nome}>
      <div className="flex items-center gap-1.5">
        <Numero
          v={s.din[chave] ?? Math.round(calculado * 100) / 100}
          on={(valor) =>
            up('dinheiro', (antes) => ({ ...antes, din: { ...antes.din, [chave]: valor } }))
          }
        />
        {s.din[chave] !== null && (
          <BotaoIcone
            n="volta"
            t={`Voltar ao calculado: ${emDinheiro(calculado, c.amb)}`}
            on={() =>
              up('dinheiro', (antes) => ({ ...antes, din: { ...antes.din, [chave]: null } }))
            }
          />
        )}
      </div>
    </Campo>
  );
  return (
    <div className="g2">
      <section className="pan">
        <div className="pt">
          <h2>Mala</h2>
          <button className="b s p" onClick={() => open(<PorItem />)}>
            Pôr item
          </button>
        </div>
        {s.op.slots && (
          <div className="mb-3">
            <div className="flex justify-between text-[.92rem] mb-1">
              <span>
                {'Espaços: '}
                <b>{c.carga}</b>
                {' de '}
                {c.cap}
              </span>
              {c.carga > c.cap && <span className="av">Sobrecarregado</span>}
            </div>
            <div className="fio gr">
              <i
                style={{
                  width: `${Math.min(100, (c.carga / Math.max(1, c.cap)) * 100)}%`,
                  background: c.carga > c.cap ? '#d8695c' : undefined,
                }}
              />
            </div>
          </div>
        )}
        {s.itens.map((item) => (
          <div key={item.id} className="it">
            <div className="flex items-center gap-2 flex-wrap">
              <b className="flex-1 min-w-[120px]">{item.n}</b>
              <span className="qt">
                <button
                  aria-label={`${item.n}: menos um`}
                  onClick={() => muda(item.id, { q: Math.max(0, item.q - 1) })}
                >
                  −
                </button>
                {item.q}
                <button
                  aria-label={`${item.n}: mais um`}
                  onClick={() => muda(item.id, { q: item.q + 1 })}
                >
                  +
                </button>
              </span>
              {item.fx && (
                <button
                  className="b s"
                  disabled={!item.q}
                  onClick={() => {
                    const ganho = solta(item.n, item.fx);
                    muda(item.id, { q: Math.max(0, item.q - 1) });
                    if (/socorro|atadura|médico|gel/i.test(item.n)) {
                      up('cura', (antes) => ({ ...antes, pv: Math.min(c.pvM, antes.pv + ganho) }));
                    }
                  }}
                >
                  {'Usar '}
                  {item.fx}
                </button>
              )}
              {(item.bo > 0 || item.pr > 0) && (
                <button
                  className={`b s${item.eq ? ' sel' : ''}`}
                  aria-pressed={item.eq}
                  onClick={() => muda(item.id, { eq: !item.eq })}
                >
                  {item.eq ? 'Vestido' : 'Vestir'}
                </button>
              )}
              <BotaoIcone
                n="lapis"
                t={`Editar ${item.n}`}
                on={() => open(<EditorDeItem i={item} />)}
              />
            </div>
            <p className="dim text-[.86rem]">
              {[
                s.op.slots && `${item.s} ${item.s === 1 ? 'espaço' : 'espaços'}`,
                s.op.slots && item.bo && `+${item.bo} de carga`,
                item.pr &&
                  `proteção ${Math.max(0, item.pr - (s.op.slots ? Math.floor(item.dg / 10) : 0))}`,
                item.x,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            {s.op.slots && item.pr > 0 && (
              <div className="flex items-center gap-2 mt-1 text-[.84rem]">
                <span className="fio gr flex-1">
                  <i style={{ width: `${(item.dg % 10) * 10}%` }} />
                </span>
                {'desgaste '}
                {item.dg % 10}/10
                <button
                  className="b s"
                  disabled={item.dg < 10}
                  onClick={() => muda(item.id, { dg: Math.max(0, item.dg - 10) })}
                >
                  Reparar
                </button>
              </div>
            )}
          </div>
        ))}
        {!s.itens.length && <p className="dim">Vazia.</p>}
      </section>
      <div className="grid gap-4">
        <Painel t="Dinheiro">
          <p className="mb-2">
            {nomeNaEpoca(CREDITO, c.amb)} <b>{c.cr}</b>
            {', '}
            {c.cx[0].toLowerCase()}.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {dinheiro('cx', `Na mão (${c.amb.mo.s})`, c.cx[1])}
            {dinheiro('pa', 'Bens', c.cx[2])}
            {dinheiro('gd', 'Gasto por dia', c.cx[3])}
          </div>
          <Campo l="Anotações" className="mt-2">
            <Texto
              area
              rows={3}
              v={s.din.x}
              on={(valor) =>
                up('campo dinheiro', (antes) => ({ ...antes, din: { ...antes.din, x: valor } }))
              }
            />
          </Campo>
        </Painel>
        <section className="pan">
          <div className="pt">
            <h2>Tomos e feitiços</h2>
            <button
              className="b s"
              onClick={() =>
                up('feitiço', (antes) => ({
                  ...antes,
                  fei: [...antes.fei, { id: novoId(), n: '', c: '', x: '' }],
                }))
              }
            >
              Anotar um
            </button>
          </div>
          {s.fei.map((feitico) => {
            const muda = (parte: Partial<Ficha['fei'][number]>) =>
              up('campo feitiço', (antes) => ({
                ...antes,
                fei: antes.fei.map((feitico2) =>
                  feitico2.id === feitico.id ? { ...feitico2, ...parte } : feitico2,
                ),
              }));
            return (
              <div key={feitico.id} className="cd mb-2 grid gap-1.5">
                <div className="grid grid-cols-[minmax(0,1fr)_110px_auto] gap-1.5">
                  <Texto
                    aria-label="Nome"
                    placeholder="Nome"
                    v={feitico.n}
                    on={(valor) => muda({ n: valor })}
                  />
                  <Texto
                    aria-label="Custo"
                    placeholder="Custo"
                    v={feitico.c}
                    on={(valor) => muda({ c: valor })}
                  />
                  <BotaoIcone
                    n="x"
                    t="Tirar"
                    on={() =>
                      up('feitiço', (antes) => ({
                        ...antes,
                        fei: antes.fei.filter((feitico2) => feitico2.id !== feitico.id),
                      }))
                    }
                  />
                </div>
                <Texto
                  area
                  rows={2}
                  aria-label="O que faz"
                  placeholder="O que faz"
                  v={feitico.x}
                  on={(valor) => muda({ x: valor })}
                />
              </div>
            );
          })}
          {!s.fei.length && <p className="dim">Ainda bem.</p>}
        </section>
      </div>
    </div>
  );
}

function PorItem() {
  const { c, up, close, open } = useFicha();
  const [busca, setBusca] = useState('');
  const achados = itensDaEpoca(c.amb.mesa ? (c.amb.base ?? 'mod') : c.amb.k).filter((item) =>
    acha(busca, item[0]),
  );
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
      <Busca v={busca} on={setBusca} />
      <div className="grid gap-1.5 sm:grid-cols-2 mt-3">
        {achados.map(([nome, espacos, carga, protecao, usa]) => (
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
                    q: 1,
                    x: '',
                    s: espacos,
                    bo: carga,
                    pr: protecao,
                    dg: 0,
                    fx: usa,
                    eq: carga > 0 || protecao > 0,
                  },
                ],
              }));
              close();
            }}
          >
            <span>
              <b>{nome}</b>
              <span className="block dim text-[.86rem]">
                {[
                  `${espacos} ${espacos === 1 ? 'espaço' : 'espaços'}`,
                  carga && `+${carga} de carga`,
                  protecao && `proteção ${protecao}`,
                  usa && `usa ${usa}`,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </span>
          </button>
        ))}
      </div>
    </Janela>
  );
}

function EditorDeItem({ i }: { i?: Item }) {
  const { up, close } = useFicha();
  const [item, setItem] = useState<Item>(
    i ?? { id: novoId(), n: '', q: 1, x: '', s: 1, bo: 0, pr: 0, dg: 0, fx: '', eq: false },
  );
  const muda = (parte: Partial<Item>) => setItem({ ...item, ...parte });
  return (
    <Janela
      t={i ? 'Editar item' : 'Escrever item'}
      w={520}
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
      <div className="grid grid-cols-2 gap-2">
        <Campo l="Nome" className="col-span-2">
          <Texto v={item.n} on={(valor) => muda({ n: valor })} />
        </Campo>
        <Campo l="Descrição" className="col-span-2">
          <Texto area rows={2} v={item.x} on={(valor) => muda({ x: valor })} />
        </Campo>
        <Campo l="Quantidade">
          <Numero v={item.q} on={(valor) => muda({ q: valor })} />
        </Campo>
        <Campo l="Espaços">
          <Numero v={item.s} on={(valor) => muda({ s: valor })} />
        </Campo>
        <Campo l="Aumenta a carga em">
          <Numero v={item.bo} on={(valor) => muda({ bo: valor })} />
        </Campo>
        <Campo l="Proteção">
          <Numero v={item.pr} on={(valor) => muda({ pr: valor })} />
        </Campo>
        <Campo l="Dado ao usar">
          <Texto v={item.fx} placeholder="1d6" on={(valor) => muda({ fx: valor })} />
        </Campo>
      </div>
    </Janela>
  );
}
