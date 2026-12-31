import type { Pericia, PericiaCriada } from './tipos';
import { useState } from 'react';
import { Aviso } from './Barras';
import { Criador } from './Criador';
import { Bonus, useRolagem } from './Rolagem';
import { ANTINATURAL, ESPECIALIDADES } from './pericias';
import { SEM_PONTOS, descricaoDaPericia, distribuiBonus } from './regras';
import { BotaoIcone, Busca, Campo, Janela, Numero, Texto, Traco, acha, useFicha } from './ui';

export function Pericias({ guia }: { guia?: boolean }) {
  const { s, c, up, open } = useFicha();
  const [editando, setEditando] = useState(false);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('');
  const mostradas = c.ps.filter(
    (pessoa) =>
      acha(busca, pessoa.k) &&
      (!guia || pessoa.k !== ANTINATURAL) &&
      (!filtro || (filtro === 'pr' ? pessoa.pro > 0 : filtro === 'al' ? pessoa.t >= 40 : pessoa.m)),
  );
  const pericia = (nome: string, parte: number) =>
    up('bônus', (antes) => {
      const antes2 = antes.sk[nome] ?? SEM_PONTOS;
      return {
        ...antes,
        sk: { ...antes.sk, [nome]: { ...antes2, b: Math.max(0, antes2.b + parte) } },
      };
    });
  return (
    <section className="pan">
      <div className="pt flex-wrap">
        <h2>{guia ? `Oito bônus de 20: ${c.bon} de 8` : 'Perícias'}</h2>
        {!editando && !guia && <Bonus />}
        {(editando || guia) && (
          <button className="b s" onClick={() => open(<MaisUmaPericia g={guia} />)}>
            Mais uma
          </button>
        )}
        {!guia &&
          (editando ? (
            <button className="b s sel" onClick={() => setEditando(false)}>
              Pronto
            </button>
          ) : (
            <BotaoIcone n="lapis" t="Editar perícias" on={() => setEditando(true)} />
          ))}
        {guia && (
          <>
            <button
              className="b s p"
              onClick={() =>
                up('bônus', (antes) =>
                  distribuiBonus(antes, { per: [], pro: c.pr ? [c.pr] : [], op: [] }),
                )
              }
            >
              Sortear o resto
            </button>
            <button
              className="b s"
              onClick={() =>
                up('bônus', (antes) => ({
                  ...antes,
                  sk: Object.fromEntries(
                    Object.entries(antes.sk).map(([chave, valor]) => [chave, { ...valor, b: 0 }]),
                  ),
                }))
              }
            >
              Limpar
            </button>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <Busca v={busca} on={setBusca} p="Buscar perícia" />
        <div className="flex flex-wrap gap-1.5">
          {[
            ['', 'Todas'],
            ['pr', 'Profissão'],
            ['al', '40 ou mais'],
            ...(guia ? [] : [['mk', 'Marcadas']]),
          ].map(([chave, nome]) => (
            <button
              key={chave}
              className={`b s${filtro === chave ? ' sel' : ''}`}
              aria-pressed={filtro === chave}
              onClick={() => setFiltro(chave)}
            >
              {nome}
            </button>
          ))}
        </div>
      </div>
      {guia ? (
        <>
          <p className="dim2 mb-2">Cada toque no + soma 20. Pode repetir a mesma, até 80.</p>
          <div className="pes">
            {mostradas.map((pericia2) => (
              <div key={pericia2.k} className={`pe gp${pericia2.pro ? ' oc' : ''}`}>
                <span className="n flex-1">{pericia2.k}</span>
                <button
                  aria-label={`${pericia2.k}: tirar bônus`}
                  disabled={!pericia2.bo}
                  onClick={() => pericia(pericia2.k, -1)}
                >
                  −
                </button>
                <b>{pericia2.t}</b>
                <button
                  aria-label={`${pericia2.k}: pôr bônus`}
                  disabled={c.bon >= 8 || pericia2.t >= 80}
                  onClick={() => pericia(pericia2.k, 1)}
                >
                  +
                </button>
              </div>
            ))}
          </div>
        </>
      ) : editando ? (
        <>
          <p className="dim mb-2 text-[.9rem]">
            Ajuste é o que evoluiu ou o que você quiser somar.
          </p>
          <div className="pes ed dg">
            <div className="pe cab">
              <span>Perícia</span>
              <span>Bônus</span>
              <span>Ajuste</span>
              <span>Total</span>
            </div>
            {mostradas.map((pericia) => (
              <div key={pericia.k} className={`pe${pericia.pro ? ' oc' : ''}`}>
                <span className="n">
                  {pericia.k} <small>{Math.max(pericia.b, pericia.pro)}</small>
                </span>
                <Numero
                  v={pericia.bo}
                  max={8}
                  aria-label={`${pericia.k}: bônus de 20`}
                  on={(valor) =>
                    up('perícias', (antes) => ({
                      ...antes,
                      sk: {
                        ...antes.sk,
                        [pericia.k]: { ...(antes.sk[pericia.k] ?? SEM_PONTOS), b: valor },
                      },
                    }))
                  }
                />
                <Numero
                  v={pericia.x}
                  max={99}
                  aria-label={`${pericia.k}: ajuste`}
                  on={(valor) =>
                    up('perícias', (antes) => ({
                      ...antes,
                      sk: {
                        ...antes.sk,
                        [pericia.k]: { ...(antes.sk[pericia.k] ?? SEM_PONTOS), x: valor },
                      },
                    }))
                  }
                />
                <b>{pericia.t}</b>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="pes">
          {mostradas.map((pericia) => (
            <LinhaDaPericia key={pericia.k} p={pericia} />
          ))}
        </div>
      )}
      {!mostradas.length && <p className="dim">Nenhuma aqui.</p>}
      {!guia && s.prof && c.falta > 0 && (
        <Aviso>
          {'Faltam '}
          {c.falta}
          {' escolhas da profissão. Abra o guia no menu.'}
        </Aviso>
      )}
    </section>
  );
}

function LinhaDaPericia({ p }: { p: Pericia }) {
  const { up, open } = useFicha();
  const { teste } = useRolagem();
  return (
    <div className={`pe${p.pro ? ' oc' : ''}${p.k === ANTINATURAL ? ' ant' : ''}`}>
      <button
        className={`mk${p.m ? ' on' : ''}`}
        aria-pressed={p.m}
        aria-label={`Marcar ${p.k}`}
        disabled={p.k === ANTINATURAL}
        onClick={() =>
          up('marca', (antes) => ({
            ...antes,
            sk: {
              ...antes.sk,
              [p.k]: { ...(antes.sk[p.k] ?? SEM_PONTOS), m: p.m ? undefined : 1 },
            },
          }))
        }
      />
      <button
        className="r dg"
        aria-label={`Rolar ${p.k}, ${p.t}`}
        onClick={() => teste({ n: p.k, k: p.t, per: p.k })}
      >
        <span className="n">{p.k}</span>
        <b className={p.t < 1 ? 'dim' : ''}>{p.t}</b>
      </button>
      <button
        className="inf"
        aria-label={`O que é ${p.k}`}
        onClick={() => open(<SobrePericia k={p.k} />)}
      >
        <Traco n="info" s={15} />
      </button>
    </div>
  );
}

function SobrePericia({ k }: { k: string }) {
  const { c, hb, open, close } = useFicha();
  const { teste } = useRolagem();
  const pericia = c.P[k];
  const criada = hb.per.find((criada) => criada[0] === k);
  const parcelas: [string, number][] = pericia
    ? [
        [pericia.pro ? 'profissão' : 'base', Math.max(pericia.b, pericia.pro)],
        ['bônus', pericia.t - pericia.x - pericia.ex - Math.max(pericia.b, pericia.pro)],
        ['passado', pericia.ex],
        ['ajuste e evolução', pericia.x],
      ].filter((parcela, i): parcela is [string, number] => +parcela[1] > 0 || !i)
    : [];
  return (
    <Janela
      t={k}
      w={480}
      foot={
        <>
          {criada && (
            <button className="b mr-auto" onClick={() => open(<CriadorDePericia p={criada} />)}>
              Editar
            </button>
          )}
          <button
            className="b p"
            onClick={() => {
              close();
              teste({ n: k, k: pericia.t, per: k });
            }}
          >
            {'Rolar '}
            {pericia?.t}
          </button>
        </>
      }
    >
      <p>{descricaoDaPericia(k, hb) || 'Sem descrição ainda.'}</p>
      <p className="dim mt-3">
        {parcelas.map(([nome, valor]) => `${nome} ${valor}`).join(' + ')}
        {' = '}
        {pericia?.t}
      </p>
    </Janela>
  );
}

export function CriadorDePericia({ p }: { p?: PericiaCriada }) {
  const { c, up, setHb, close } = useFicha();
  const [nome, setNome] = useState(p?.[0] ?? '');
  const [base, setBase] = useState(p?.[1] ?? 0);
  const [texto, setTexto] = useState(p?.[2] ?? '');
  const limpo = nome.trim();
  const repetida = limpo !== p?.[0] && !!c.P[limpo];
  return (
    <Janela
      t={p ? 'Editar perícia' : 'Criar perícia'}
      w={520}
      foot={
        <button
          className="b p"
          disabled={!limpo || repetida}
          onClick={() => {
            setHb((mesa) => ({
              ...mesa,
              per: [
                ...mesa.per.filter((criada) => criada[0] !== limpo && criada[0] !== p?.[0]),
                [limpo, base, texto.trim()],
              ],
            }));
            up('perícia', (antes) => {
              const sk = Object.fromEntries(
                Object.entries(antes.sk).map(([k, pontos]) => [k === p?.[0] ? limpo : k, pontos]),
              );
              return {
                ...antes,
                sk,
                ext: [...new Set([...antes.ext.filter((pericia) => pericia !== p?.[0]), limpo])],
              };
            });
            close();
          }}
        >
          Guardar
        </button>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-2">
        <Campo l="Nome">
          <Texto v={nome} on={setNome} />
        </Campo>
        <Campo l="Base (%)">
          <Numero v={base} max={99} on={setBase} />
        </Campo>
        <Campo l="O que ela faz" className="col-span-2">
          <Texto area rows={3} v={texto} on={setTexto} />
        </Campo>
      </div>
      {repetida && <p className="av mt-2">Já existe uma com esse nome.</p>}
    </Janela>
  );
}

function MaisUmaPericia({ g }: { g?: boolean | undefined }) {
  const { c, hb, up, close, open } = useFicha();
  const [tipo, setTipo] = useState('Ofício');
  const [qual, setQual] = useState('');
  const nome = `${tipo} (${qual.trim()})`;
  const close2 = () => (g ? open(<Criador ini={2} />) : close());
  const poe = (nome: string) => {
    up('perícia', (antes) => ({ ...antes, ext: [...new Set([...antes.ext, nome])] }));
    close2();
  };
  const daMesa = hb.per.filter((criada) => !c.P[criada[0]]);
  return (
    <Janela
      t="Mais uma perícia"
      w={560}
      on={close2}
      foot={
        <>
          {!g && (
            <button className="b mr-auto" onClick={() => open(<CriadorDePericia />)}>
              Criar do zero
            </button>
          )}
          <button className="b p" disabled={!qual.trim() || !!c.P[nome]} onClick={() => poe(nome)}>
            Pôr na ficha
          </button>
        </>
      }
    >
      {daMesa.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {daMesa.map((criada) => (
            <button key={criada[0]} className="b s" onClick={() => poe(criada[0])}>
              {criada[0]} {criada[1]}
            </button>
          ))}
        </div>
      )}
      <Campo l="Tipo">
        <select
          value={tipo}
          onChange={(evento) => {
            setTipo(evento.target.value);
            setQual('');
          }}
        >
          {Object.keys(ESPECIALIDADES).map((chave) => (
            <option key={chave}>{chave}</option>
          ))}
        </select>
      </Campo>
      <Campo l="Qual" className="mt-2">
        <Texto v={qual} on={setQual} />
      </Campo>
      <div className="flex flex-wrap gap-1.5 mt-3">
        {ESPECIALIDADES[tipo][0].map((item) => (
          <button
            key={item}
            className={`b s${qual === item ? ' sel' : ''}`}
            onClick={() => setQual(item)}
          >
            {item}
          </button>
        ))}
      </div>
    </Janela>
  );
}
