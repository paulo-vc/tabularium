import type { Arma, Item } from './tipos';
import { useState } from 'react';
import { SofrerDano } from './Barras';
import { EditorDeItem, PorItem } from './Mala';
import { Bonus, useRolagem } from './Rolagem';
import { ARMAS, armaNova, danoEmTexto } from './equipamento';
import { existeEm } from './ocupacoes';
import { LUTA } from './pericias';
import { chaveDaEpoca, novoId } from './regras';
import { REGRAS } from './textos';
import {
  Figura,
  BotaoIcone,
  Busca,
  Campo,
  Janela,
  Numero,
  Painel,
  Texto,
  acha,
  useFicha,
} from './ui';

export function Combate() {
  const { s, c, up, open } = useFicha();
  const { teste, mata } = useRolagem();
  const soco = {
    id: 'soco',
    n: 'Mãos vazias',
    sk: LUTA,
    d: '1d4+DX-1',
    le: 0,
    al: 'Toque',
    mu: 0,
    mm: 0,
    pe: 0,
  };
  const muda = (id: string, parte: Partial<Arma>) =>
    up('arma', (antes) => ({
      ...antes,
      armas: antes.armas.map((arma) => (arma.id === id ? { ...arma, ...parte } : arma)),
    }));
  const mudaItem = (id: string, parte: Partial<Item>) =>
    up('item', (antes) => ({
      ...antes,
      itens: antes.itens.map((item) => (item.id === id ? { ...item, ...parte } : item)),
    }));
  const somado = +c.dx - 1;
  const danoDoSoco = `1d4${somado ? ` ${somado > 0 ? '+' : '−'} ${Math.abs(somado)}` : ''}`;
  return (
    <div className="g2">
      <section className="pan">
        <div className="pt flex-wrap">
          <h2>Armas</h2>
          <Bonus />
          <button className="b s p" onClick={() => open(<PegarArma />)}>
            Pegar
          </button>
        </div>
        <div className="grid gap-3">
          {[soco, ...s.armas].map((arma) => {
            const pontos = c.P[arma.sk]?.t ?? 0;
            const vazia = arma.mm > 0 && arma.mu <= 0;
            return (
              <div key={arma.id} className="ar">
                <span className="ari">
                  <Figura
                    n={
                      arma.id === 'soco'
                        ? 'briga'
                        : /granada|dinam|molot/i.test(arma.n)
                          ? 'granada'
                          : /machado/i.test(arma.n)
                            ? 'machado'
                            : /pistola|revólver|taser/i.test(arma.n)
                              ? 'arma'
                              : arma.mm
                                ? 'rifle'
                                : 'faca'
                    }
                    s={38}
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <b className="text-[1.08rem] flex-1 min-w-0">{arma.n}</b>
                    {arma.id !== 'soco' && (
                      <BotaoIcone
                        n="lapis"
                        t={`Editar ${arma.n}`}
                        on={() => open(<EditorDeArma a={arma} />)}
                      />
                    )}
                  </div>
                  <p className="dim text-[.88rem]">
                    {[arma.sk, arma.al, arma.pe && `perfura ${arma.pe}`].filter(Boolean).join(', ')}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <button
                      className="b s p"
                      disabled={vazia}
                      onClick={() => {
                        teste({
                          n: arma.n,
                          k: pontos,
                          per: c.P[arma.sk] ? arma.sk : undefined,
                          dano: arma.d || arma.le ? { f: arma.d, le: arma.le } : undefined,
                        });
                        if (arma.mm) {
                          muda(arma.id, { mu: Math.max(0, arma.mu - 1) });
                        }
                      }}
                    >
                      {'Atacar '}
                      {pontos}
                    </button>
                    {arma.d && (
                      <span className="tg">
                        {arma.id === 'soco' ? danoDoSoco : danoEmTexto(arma.d, c.dx)}
                      </span>
                    )}
                    {arma.le > 0 && (
                      <button className="b s" onClick={() => mata(arma.n, arma.le)}>
                        {'Letalidade '}
                        {arma.le}
                      </button>
                    )}
                    {arma.mm > 0 && (
                      <span className="tg mun">
                        <button
                          aria-label="Tirar um tiro"
                          onClick={() => muda(arma.id, { mu: Math.max(0, arma.mu - 1) })}
                        >
                          −
                        </button>
                        {arma.mu}/{arma.mm}
                        <button
                          aria-label="Pôr um tiro"
                          onClick={() => muda(arma.id, { mu: Math.min(arma.mm, arma.mu + 1) })}
                        >
                          +
                        </button>
                        <button onClick={() => muda(arma.id, { mu: arma.mm })}>recarregar</button>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <div className="grid gap-4">
        <section className="pan">
          <div className="pt">
            <h2>Equipamento</h2>
            <button className="b s p" onClick={() => open(<PorItem />)}>
              Pôr item
            </button>
          </div>
          {s.itens.map((item) => (
            <div key={item.id} className="it">
              <div className="flex items-center gap-2 flex-wrap">
                <b className="flex-1 min-w-[120px]">{item.n}</b>
                <span className="qt">
                  <button
                    aria-label={`${item.n}: menos um`}
                    onClick={() => mudaItem(item.id, { q: Math.max(0, item.q - 1) })}
                  >
                    −
                  </button>
                  {item.q}
                  <button
                    aria-label={`${item.n}: mais um`}
                    onClick={() => mudaItem(item.id, { q: item.q + 1 })}
                  >
                    +
                  </button>
                </span>
                {item.pr > 0 && (
                  <button
                    className={`b s${item.eq ? ' sel' : ''}`}
                    aria-pressed={item.eq}
                    onClick={() => mudaItem(item.id, { eq: !item.eq })}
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
              {(item.pr > 0 || item.x) && (
                <p className="dim text-[.88rem]">
                  {[item.pr && `proteção ${item.pr}`, item.x].filter(Boolean).join(', ')}
                </p>
              )}
            </div>
          ))}
          {!s.itens.length && <p className="dim">Só a roupa do corpo.</p>}
        </section>
        <Painel t="Combate em poucas linhas">
          {REGRAS.filter(([nome]) => /Letal|Vida|Mirar|Situação/.test(nome)).map(
            ([nome, texto]) => (
              <p key={nome} className="mb-2 dim2">
                <b>{nome}.</b> {texto}
              </p>
            ),
          )}
          <button className="b s" onClick={() => open(<SofrerDano />)}>
            Sofrer dano
          </button>
        </Painel>
      </div>
    </div>
  );
}

function PegarArma() {
  const { c, up, close, open } = useFicha();
  const [busca, setBusca] = useState('');
  const [todas, setTodas] = useState(false);
  return (
    <Janela
      t="Pegar arma"
      w={760}
      foot={
        <button className="b mr-auto" onClick={() => open(<EditorDeArma />)}>
          Escrever uma
        </button>
      }
    >
      <div className="flex flex-wrap gap-2 mb-3">
        <Busca v={busca} on={setBusca} />
        <button
          className={`b${todas ? ' sel' : ''}`}
          aria-pressed={todas}
          onClick={() => setTodas(!todas)}
        >
          De todas as épocas
        </button>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {ARMAS.filter(
          (arma) => (todas || existeEm(arma.e, chaveDaEpoca(c.op))) && acha(busca, arma.n, arma.sk),
        ).map((achada) => (
          <button
            key={achada.n}
            className="opt"
            onClick={() => {
              up('arma', (antes) => ({ ...antes, armas: [...antes.armas, armaNova(achada)] }));
              close();
            }}
          >
            <span>
              <b>{achada.n}</b>
              <span className="block dim2 text-[.9rem]">
                {[
                  achada.sk,
                  achada.d &&
                    (/^\d/.test(achada.d)
                      ? `dano ${achada.d.replace('DX', 'extra')}`
                      : achada.d.toLowerCase()),
                  achada.le && `letalidade ${achada.le}`,
                  achada.al,
                  achada.mu > 1 && `${achada.mu} tiros`,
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

function EditorDeArma({ a }: { a?: Arma }) {
  const { c, up, close } = useFicha();
  const [arma, setArma] = useState<Arma>(
    a ?? {
      id: novoId(),
      n: '',
      sk: 'Armas de Fogo',
      d: '1d10',
      le: 0,
      al: '15 m',
      mu: 0,
      mm: 0,
      pe: 0,
    },
  );
  const muda = (parte: Partial<Arma>) => setArma({ ...arma, ...parte });
  return (
    <Janela
      t={a ? 'Editar arma' : 'Escrever arma'}
      w={560}
      foot={
        <>
          {a && (
            <button
              className="b g mr-auto"
              onClick={() => {
                up('arma', (antes) => ({
                  ...antes,
                  armas: antes.armas.filter((arma) => arma.id !== a.id),
                }));
                close();
              }}
            >
              Tirar
            </button>
          )}
          <button
            className="b p"
            disabled={!arma.n.trim()}
            onClick={() => {
              up('arma', (antes) => ({
                ...antes,
                armas: a
                  ? antes.armas.map((arma2) => (arma2.id === a.id ? arma : arma2))
                  : [...antes.armas, arma],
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
          <Texto v={arma.n} on={(valor) => muda({ n: valor })} />
        </Campo>
        <Campo l="Perícia" className="col-span-2">
          <select value={arma.sk} onChange={(evento) => muda({ sk: evento.target.value })}>
            {c.ps.map((item) => (
              <option key={item.k}>{item.k}</option>
            ))}
          </select>
        </Campo>
        <Campo l="Dano (DX é o extra)">
          <Texto v={arma.d} on={(valor) => muda({ d: valor })} />
        </Campo>
        <Campo l="Letalidade (0 se não tem)">
          <Numero v={arma.le} max={99} on={(valor) => muda({ le: valor })} />
        </Campo>
        <Campo l="Alcance">
          <Texto v={arma.al} on={(valor) => muda({ al: valor })} />
        </Campo>
        <Campo l="Perfuração">
          <Numero v={arma.pe} on={(valor) => muda({ pe: valor })} />
        </Campo>
        <Campo l="Tiros">
          <Numero v={arma.mm} on={(valor) => muda({ mm: valor, mu: valor })} />
        </Campo>
      </div>
    </Janela>
  );
}
