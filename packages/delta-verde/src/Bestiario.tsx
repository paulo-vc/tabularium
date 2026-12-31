import type { Ataque, Criatura, NaCena, PoeNaCena } from './tipos';
import { useMemo, useState } from 'react';
import { confirma } from './Confirmacao';
import { Bonus, useRolagem } from './Rolagem';
import { porque, escolheArquivo, leRetrato } from './arquivos';
import {
  CARACTERISTICAS_DA_CRIATURA,
  CRIATURAS,
  GRUPOS,
  SIGLAS_DA_CRIATURA,
  danoDoAtaque,
  danoExtraDaCriatura,
  vidaDaCriatura,
} from './criaturas';
import { dado } from './dados';
import { EPOCAS } from './epocas';
import ICONES from './icones';
import { serveNaEpoca } from './ocupacoes';
import { novoId } from './regras';
import {
  estilo,
  BotaoIcone,
  Busca,
  Campo,
  Figura,
  Janela,
  Numero,
  Texto,
  acha,
  useFicha,
} from './ui';

const corDoGrupo = (grupo: string) =>
  estilo({ '--c': GRUPOS.find((grupo2) => grupo2[0] === grupo)?.[2] ?? '#888' });

const RetratoDaCriatura = ({ b, s }: { b: Criatura; s: number }) =>
  b.img ? <img src={b.img} alt="" /> : <Figura n={ICONES[b.ic] ? b.ic : 'bicho'} s={s} />;

export function Bestiario({ amb, cena }: { amb?: string; cena?: PoeNaCena }) {
  const { hb, open } = useFicha();
  const [busca, setBusca] = useState('');
  const [grupo, setGrupo] = useState('');
  const [epoca, setEpoca] = useState(amb ?? '');
  const minhas = hb.bi ?? [];
  const achadas = useMemo(
    () =>
      [...minhas, ...CRIATURAS].filter(
        (criatura) =>
          (!grupo || (grupo === '+' ? criatura.meu : criatura.g === grupo)) &&
          (!epoca || criatura.meu || serveNaEpoca(criatura.e, epoca)) &&
          acha(busca, criatura.n, criatura.x),
      ),
    [minhas, grupo, epoca, busca],
  );
  return (
    <>
      <div className="flex flex-wrap gap-2 mb-3">
        <Busca v={busca} on={setBusca} p="Buscar criatura" />
        <select
          aria-label="Época"
          className="!w-[190px]"
          value={epoca}
          onChange={(evento) => setEpoca(evento.target.value)}
        >
          <option value="">Todas as épocas</option>
          {EPOCAS.map((epoca) => (
            <option key={epoca.k} value={epoca.k}>
              {epoca.n}
            </option>
          ))}
        </select>
        <button className="b p" onClick={() => open(<CriadorDeCriatura cena={cena} />)}>
          Criar criatura
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-4">
        {[['', 'Todas'], ...(minhas.length ? [['+', 'Minhas'] as const] : []), ...GRUPOS].map(
          ([chave, nome]) => (
            <button
              key={chave}
              className={`b s${grupo === chave ? ' sel' : ''}`}
              aria-pressed={grupo === chave}
              onClick={() => setGrupo(chave)}
            >
              {nome}
            </button>
          ),
        )}
      </div>
      <div className="bis">
        {achadas.map((achada) => (
          <button
            key={achada.id}
            className="bi"
            style={corDoGrupo(achada.g)}
            onClick={() => open(<FichaDaCriatura b={achada} cena={cena} />)}
          >
            <span className="bif">
              <RetratoDaCriatura b={achada} s={62} />
            </span>
            <span className="bit">
              <b>{achada.n}</b>
              <small>
                {'Vida '}
                {vidaDaCriatura(achada)}
                {achada.arm ? `, armadura ${achada.arm}` : ''}
              </small>
              <small>
                {'Sanidade '}
                {achada.san}
              </small>
            </span>
          </button>
        ))}
      </div>
      {!achadas.length && <p className="dim py-4">Nada com esse filtro.</p>}
    </>
  );
}

export function FichaDaCriatura({
  b,
  cena,
  p,
  md,
}: {
  b: Criatura;
  cena?: PoeNaCena;
  p?: NaCena;
  md?: (parte: Partial<NaCena>) => void;
}) {
  const { open, close, setHb, toast } = useFicha();
  const { teste, solta, mata } = useRolagem();
  const maximo = vidaDaCriatura(b);
  const [vida, setVida] = useState(p?.pv ?? maximo);
  const [dano, setDano] = useState(0);
  const mudaVida = (pv: number) => {
    const novo = Math.max(0, Math.min(maximo, pv));
    setVida(novo);
    md?.({ pv: novo });
  };
  const extra = danoExtraDaCriatura(b);
  const [sePassar, seFalhar] = b.san.split('/');
  const copia = () => {
    const nova = { ...b, id: novoId(), n: b.meu ? `${b.n} (cópia)` : b.n, meu: 1 };
    open(<CriadorDeCriatura b={nova} cena={cena} />);
  };
  return (
    <Janela
      t={b.n}
      w={860}
      foot={
        <>
          {b.meu && (
            <button
              className="b g mr-auto"
              onClick={async () => {
                if (
                  await confirma({
                    title: `Apagar ${b.n}?`,
                    message: 'Não dá para desfazer.',
                    confirmLabel: 'Apagar',
                    danger: true,
                  })
                ) {
                  setHb((mesa) => ({
                    ...mesa,
                    bi: (mesa.bi ?? []).filter((criatura) => criatura.id !== b.id),
                  }));
                  close();
                }
              }}
            >
              Apagar
            </button>
          )}
          {!p && (
            <button
              className="b"
              onClick={() => (b.meu ? open(<CriadorDeCriatura b={b} cena={cena} />) : copia())}
            >
              {b.meu ? 'Editar' : 'Copiar e mudar'}
            </button>
          )}
          {cena ? (
            <button
              className="b p"
              onClick={() => {
                cena(b);
                toast(`${b.n} na cena`);
                close();
              }}
            >
              Pôr na cena
            </button>
          ) : (
            <button className="b p" onClick={close}>
              Fechar
            </button>
          )}
        </>
      }
    >
      <div className="grid md:grid-cols-[230px_minmax(0,1fr)] gap-5" style={corDoGrupo(b.g)}>
        <div className="grid gap-3 content-start">
          <div className="bif gd">
            <RetratoDaCriatura b={b} s={130} />
          </div>
          <p className="lab">{GRUPOS.find((grupo) => grupo[0] === b.g)?.[1]}</p>
          <p className="dim2">{b.x}</p>
        </div>
        <div className="grid gap-4 content-start">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Bonus />
            <span className="dim text-[.88rem]">Toque para rolar</span>
          </div>
          <div className="ats6">
            {CARACTERISTICAS_DA_CRIATURA.map((chave) => (
              <button
                key={chave}
                className="at6"
                aria-label={`Rolar ${SIGLAS_DA_CRIATURA[chave]}, ${b.a[chave] * 5}`}
                title={`Teste de ${b.a[chave] * 5}`}
                onClick={() =>
                  teste({
                    n: `${SIGLAS_DA_CRIATURA[chave]}, ${b.n}`,
                    k: b.a[chave] * 5,
                    livre: true,
                  })
                }
              >
                <span>{SIGLAS_DA_CRIATURA[chave]}</span>
                <b>{b.a[chave] || '–'}</b>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div
              className="bar2 flex-1"
              style={estilo({ '--c': '#c9453d', '--c2': '#7d1f1f' })}
              role="meter"
              aria-label="Vida"
              aria-valuenow={vida}
              aria-valuemin={0}
              aria-valuemax={maximo}
            >
              <i style={{ width: `${(vida / maximo) * 100}%` }} />
              <button aria-label="Vida: menos 1" onClick={() => mudaVida(vida - 1)}>
                ‹
              </button>
              <span>
                <b>
                  {vida}/{maximo}
                </b>
              </span>
              <button aria-label="Vida: mais 1" onClick={() => mudaVida(vida + 1)}>
                ›
              </button>
            </div>
            <Numero className="!w-16" aria-label="Dano sofrido" v={dano} on={setDano} />
            <button
              className="b s"
              disabled={!dano}
              title={b.arm ? `Desconta ${b.arm} de armadura` : undefined}
              onClick={() => {
                mudaVida(vida - Math.max(0, dano - b.arm));
                setDano(0);
              }}
            >
              Dano
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="tg">
              {'Movimento '}
              {b.mov}
            </span>
            <span className="tg">
              {'Dano extra '}
              {extra === '0' ? 'nenhum' : extra}
            </span>
            <span className="tg">
              {'Vontade '}
              {b.a.pod}
            </span>
            {b.arm > 0 && (
              <span className="tg">
                {'Armadura '}
                {b.arm}
                {b.ax ? `, ${b.ax}` : ''}
              </span>
            )}
          </div>
          <div>
            <p className="lab">Ataques</p>
            <div className="grid gap-2">
              {b.at.map((ataque, i) => {
                const formula = danoDoAtaque(ataque.d, b);
                const temDado = /\dd/.test(formula);
                return (
                  <div key={i} className="cd">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <b className="flex-1 min-w-[110px]">{ataque.n}</b>
                      <button
                        className="b s p"
                        onClick={() =>
                          teste({
                            n: `${ataque.n}, ${b.n}`,
                            k: ataque.v,
                            livre: true,
                            dano:
                              temDado || ataque.le
                                ? { f: temDado ? formula : '', le: ataque.le }
                                : undefined,
                          })
                        }
                      >
                        {'Atacar '}
                        {ataque.v}
                      </button>
                      {temDado && (
                        <button
                          className="b s"
                          onClick={() => solta(`${ataque.n}, ${b.n}`, formula)}
                        >
                          {'Dano '}
                          {formula}
                        </button>
                      )}
                      {ataque.le > 0 && (
                        <button
                          className="b s"
                          onClick={() => mata(`${ataque.n}, ${b.n}`, ataque.le)}
                        >
                          {'Letalidade '}
                          {ataque.le}
                        </button>
                      )}
                    </div>
                    {ataque.x && <p className="dim2 text-[.92rem] mt-1">{ataque.x}</p>}
                  </div>
                );
              })}
            </div>
          </div>
          {b.sk.length > 0 && (
            <div>
              <p className="lab">Perícias</p>
              <div className="flex flex-wrap gap-1.5">
                {b.sk.map(([nome, valor]) => (
                  <button
                    key={nome}
                    className="b s"
                    onClick={() => teste({ n: `${nome}, ${b.n}`, k: valor, livre: true })}
                  >
                    {nome} {valor}
                  </button>
                ))}
              </div>
            </div>
          )}
          {b.ab.length > 0 && (
            <div className="grid gap-1.5">
              {b.ab.map(([nome, texto]) => (
                <p key={nome}>
                  <b>{nome}.</b> {texto}
                </p>
              ))}
            </div>
          )}
          {b.san !== '0/0' && (
            <div className="cd flex flex-wrap items-center gap-1.5">
              <span className="flex-1 min-w-[150px]">
                <b>
                  {'Ver a criatura custa '}
                  {b.san}
                </b>
                {' de Sanidade.'}
              </span>
              {[
                [sePassar, 'Passou'],
                [seFalhar, 'Falhou'],
              ].map(([chave, nome]) =>
                /d/.test(chave) ? (
                  <button
                    key={nome}
                    className="b s"
                    onClick={() => solta(`Sanidade: ${nome.toLowerCase()}`, chave)}
                  >
                    {nome}
                    {': '}
                    {chave}
                  </button>
                ) : (
                  <span key={nome} className="tg">
                    {nome}
                    {': '}
                    {chave}
                  </span>
                ),
              )}
            </div>
          )}
          {b.fr && <ComoVencer x={b.fr} />}
        </div>
      </div>
    </Janela>
  );
}

function ComoVencer({ x }: { x: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="cd">
      <div className="flex items-center gap-2">
        <b className="flex-1">Como vencer ou escapar</b>
        <button className="b s" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
          {aberto ? 'Esconder' : 'Ver'}
        </button>
      </div>
      {aberto && <p className="mt-1.5">{x}</p>}
    </div>
  );
}

function CriadorDeCriatura({ b, cena }: { b?: Criatura; cena?: PoeNaCena }) {
  const { setHb, open, toast } = useFicha();
  const [nova, setNova] = useState<Criatura>(
    b ?? {
      id: novoId(),
      n: '',
      g: 'm',
      e: '*',
      ic: 'bicho',
      x: '',
      fr: '',
      a: { for: 12, con: 12, des: 10, int: 10, pod: 10 },
      mov: '8',
      arm: 0,
      ax: '',
      san: '0/1d6',
      sk: [],
      at: [{ n: 'Garras', v: 45, d: '1d6+DX', le: 0 }],
      ab: [],
      meu: 1,
    },
  );
  const muda = (parte: Partial<Criatura>) => setNova({ ...nova, ...parte });
  const mudaAtaque = (i2: number, parte: Partial<Ataque>) =>
    muda({ at: nova.at.map((ataque, i) => (i === i2 ? { ...ataque, ...parte } : ataque)) });
  const sanidadeCerta = /^[\dd+]+\/[\dd+]+$/.test(nova.san);
  const figuras = [
    'bicho',
    'cth',
    'peixe',
    'mina',
    'shog',
    'carni',
    'noct',
    'antig',
    'yith',
    'polipo',
    'cao',
    'gug',
    'lua',
    'verme',
    'serp',
    'rato',
    'nyar',
    'cabra',
    'cult',
    'feit',
    'lobo',
    'urso',
    'cobra',
    'zumbi',
    'vamp',
    'lobis',
    'fant',
    'mum',
    'esq',
    'corpo',
    'boi',
    'mula',
    'kappa',
    'tengu',
    'jor',
    'yurei',
    'gangue',
    'sold',
    'agente',
    'robo',
    'onca',
    'jacare',
    'tubarao',
    'enxame',
  ].filter((item) => ICONES[item]);
  return (
    <Janela
      t={b ? 'Editar criatura' : 'Criar criatura'}
      w={820}
      foot={
        <button
          className="b p"
          disabled={!nova.n.trim() || !sanidadeCerta}
          onClick={() => {
            const pronta = { ...nova, n: nova.n.trim() };
            setHb((mesa) => ({
              ...mesa,
              bi: [pronta, ...(mesa.bi ?? []).filter((criatura) => criatura.id !== pronta.id)],
            }));
            open(<FichaDaCriatura b={pronta} cena={cena} />);
          }}
        >
          Guardar
        </button>
      }
    >
      <div className="grid gap-4">
        <div className="grid sm:grid-cols-4 gap-2">
          <Campo l="Nome" className="sm:col-span-2">
            <Texto v={nova.n} on={(valor) => muda({ n: valor })} />
          </Campo>
          <Campo l="Grupo">
            <select value={nova.g} onChange={(evento) => muda({ g: evento.target.value })}>
              {GRUPOS.map(([chave, nome]) => (
                <option key={chave} value={chave}>
                  {nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo l="Sanidade (passa/falha)">
            <Texto v={nova.san} on={(valor) => muda({ san: valor.replace(/\s/g, '') })} />
          </Campo>
        </div>
        {!sanidadeCerta && <p className="av">Escreva a Sanidade como 0/1d6.</p>}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {CARACTERISTICAS_DA_CRIATURA.map((chave) => (
            <Campo key={chave} l={SIGLAS_DA_CRIATURA[chave]}>
              <Numero
                v={nova.a[chave]}
                max={400}
                on={(valor) => muda({ a: { ...nova.a, [chave]: valor } })}
              />
            </Campo>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="dim">
            {'Vida '}
            {vidaDaCriatura(nova)}
            {', dano extra '}
            {danoExtraDaCriatura(nova)}.
          </span>
          <span className="ml-auto dim text-[.9rem]">Força pronta:</span>
          {(
            [
              ['Fraca', 8],
              ['Comum', 11],
              ['Perigosa', 18],
              ['Enorme', 40],
            ] as const
          ).map(([chave, nome]) => (
            <button
              key={chave}
              className="b s"
              onClick={() => {
                const valor = () => Math.max(1, nome + dado(5) - 3);
                muda({
                  a: {
                    for: valor(),
                    con: valor(),
                    des: 9 + dado(6),
                    int: nova.a.int,
                    pod: 7 + dado(8),
                  },
                });
              }}
            >
              {chave}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Campo l="Movimento">
            <Texto v={nova.mov} on={(valor) => muda({ mov: valor })} />
          </Campo>
          <Campo l="Armadura">
            <Numero v={nova.arm} on={(valor) => muda({ arm: valor })} />
          </Campo>
          <Campo l="De quê">
            <Texto v={nova.ax} on={(valor) => muda({ ax: valor })} />
          </Campo>
        </div>
        <div>
          <p className="lab">Ataques: nome, chance, dano (DX é o extra) e letalidade</p>
          <div className="grid gap-2">
            {nova.at.map((ataque, i) => (
              <div
                key={i}
                className="cd grid grid-cols-[minmax(0,1.4fr)_52px_minmax(0,1fr)_52px_auto] gap-1.5"
              >
                <Texto
                  aria-label="Nome do ataque"
                  v={ataque.n}
                  on={(valor) => mudaAtaque(i, { n: valor })}
                />
                <Numero
                  aria-label="Chance"
                  v={ataque.v}
                  max={100}
                  on={(valor) => mudaAtaque(i, { v: valor })}
                />
                <Texto aria-label="Dano" v={ataque.d} on={(valor) => mudaAtaque(i, { d: valor })} />
                <Numero
                  aria-label="Letalidade"
                  v={ataque.le}
                  max={99}
                  on={(valor) => mudaAtaque(i, { le: valor })}
                />
                <BotaoIcone
                  n="x"
                  t={`Tirar ${ataque.n}`}
                  on={() => muda({ at: nova.at.filter((ataque, i3) => i3 !== i) })}
                />
                <Texto
                  className="col-span-5"
                  aria-label="Efeito"
                  placeholder="Efeito, se tiver"
                  v={ataque.x ?? ''}
                  on={(valor) => mudaAtaque(i, { x: valor })}
                />
              </div>
            ))}
            <button
              className="b s"
              onClick={() => muda({ at: [...nova.at, { n: 'Ataque', v: 40, d: '1d6+DX', le: 0 }] })}
            >
              Mais um ataque
            </button>
          </div>
        </div>
        <div>
          <p className="lab">Poderes</p>
          <div className="grid gap-2">
            {nova.ab.map(([nome, texto], i) => (
              <div key={i} className="cd grid grid-cols-[minmax(0,1fr)_auto] gap-1.5">
                <Texto
                  aria-label="Nome do poder"
                  v={nome}
                  on={(valor) =>
                    muda({ ab: nova.ab.map((poder, i3) => (i3 === i ? [valor, texto] : poder)) })
                  }
                />
                <BotaoIcone
                  n="x"
                  t={`Tirar ${nome}`}
                  on={() => muda({ ab: nova.ab.filter((poder, i3) => i3 !== i) })}
                />
                <Texto
                  className="col-span-2"
                  area
                  rows={2}
                  aria-label="O que faz"
                  v={texto}
                  on={(valor) =>
                    muda({ ab: nova.ab.map((poder, i3) => (i3 === i ? [nome, valor] : poder)) })
                  }
                />
              </div>
            ))}
            <button className="b s" onClick={() => muda({ ab: [...nova.ab, ['Poder', '']] })}>
              Mais um poder
            </button>
          </div>
        </div>
        <Campo l="Perícias, separadas por vírgula">
          <PericiasEmTexto v={nova.sk} on={(valor) => muda({ sk: valor })} />
        </Campo>
        <Campo l="Descrição">
          <Texto area rows={3} v={nova.x} on={(valor) => muda({ x: valor })} />
        </Campo>
        <Campo l="Como vencer ou escapar">
          <Texto area rows={2} v={nova.fr} on={(valor) => muda({ fr: valor })} />
        </Campo>
        <div>
          <p className="lab">Figura</p>
          <div className="flex gap-2 mb-2">
            <button
              className="b s"
              onClick={async () => {
                const arquivo = await escolheArquivo('image/*');
                if (arquivo) {
                  try {
                    muda({ img: await leRetrato(arquivo) });
                  } catch (erro) {
                    toast(porque(erro));
                  }
                }
              }}
            >
              Usar uma foto
            </button>
            {nova.img && (
              <button className="b s g" onClick={() => muda({ img: undefined })}>
                Tirar a foto
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {figuras.map((figura) => (
              <button
                key={figura}
                className={`b s !p-1.5${nova.ic === figura && !nova.img ? ' sel' : ''}`}
                aria-label={`Figura ${figura}`}
                onClick={() => muda({ ic: figura, img: undefined })}
              >
                <Figura n={figura} s={30} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Janela>
  );
}

function PericiasEmTexto({
  v,
  on,
}: {
  v: [string, number][];
  on: (valor: [string, number][]) => void;
}) {
  const [escrito, setEscrito] = useState(v.map(([chave, nome]) => `${chave} ${nome}`).join(', '));
  return (
    <Texto
      v={escrito}
      placeholder="Furtividade 60, Alerta 45"
      on={(valor) => {
        setEscrito(valor);
        on(
          valor
            .split(',')
            .map((item) => /^(.+?)\s+(\d+)/.exec(item.trim()))
            .filter((item) => !!item)
            .map((item) => [item[1], +item[2]]),
        );
      }}
    />
  );
}
