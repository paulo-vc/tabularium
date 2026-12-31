import type { Chave, Pericia, PericiaCriada, Pontos } from './tipos';
import { useState } from 'react';
import { Bonus, useRolagem } from './Rolagem';
import {
  CREDITO,
  ESPECIALIDADES,
  MYTHOS,
  baseDaPericia,
  descricaoDaPericia,
  nomeNaEpoca,
} from './pericias';
import { distribuiPontos, limpaPontos, niveis } from './regras';
import { BotaoIcone, Busca, Campo, Janela, Numero, Texto, Traco, acha, useFicha } from './ui';

export function Pericias({ guia }: { guia?: boolean }) {
  const { c, up, open } = useFicha();
  const [editando, setEditando] = useState(!!guia);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState(guia ? 'oc' : '');
  const mostradas = c.ps.filter(
    (pessoa) =>
      acha(busca, nomeNaEpoca(pessoa.k, c.amb)) &&
      (!filtro ||
        (filtro === 'oc'
          ? pessoa.oc
          : filtro === 'pt'
            ? pessoa.o + pessoa.p + pessoa.x > 0
            : pessoa.m)),
  );
  const muda = (nome: string, parte: Partial<Pontos>) =>
    up('perícias', (antes) => ({
      ...antes,
      sk: { ...antes.sk, [nome]: { ...(antes.sk[nome] ?? { o: 0, p: 0, x: 0 }), ...parte } },
    }));
  return (
    <section className="pan">
      <div className="pt flex-wrap">
        <h2>Perícias</h2>
        {!editando && <Bonus />}
        {editando && (
          <button className="b s" onClick={() => open(<MaisUmaPericia />)}>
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
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <Busca v={busca} on={setBusca} p="Buscar perícia" />
        <div className="flex flex-wrap gap-1.5">
          {[
            ['', 'Todas'],
            ['oc', 'Ocupação'],
            ['pt', 'Com pontos'],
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
      {editando && <PontosDaOcupacao />}
      <div className={editando ? 'pes ed' : 'pes'}>
        {editando && (
          <div className="pe cab">
            <span>Perícia</span>
            <span>Ocup.</span>
            <span>Inter.</span>
            <span>Extra</span>
            <span>Total</span>
          </div>
        )}
        {mostradas.map((pericia) =>
          editando ? (
            <div key={pericia.k} className={`pe${pericia.oc ? ' oc' : ''}`}>
              <span className="n">
                {nomeNaEpoca(pericia.k, c.amb)} <small>{pericia.b}</small>
              </span>
              <Numero
                v={pericia.o}
                aria-label={`${pericia.k}: pontos de ocupação`}
                on={(valor) => muda(pericia.k, { o: valor })}
              />
              <Numero
                v={pericia.p}
                aria-label={`${pericia.k}: pontos de interesse`}
                on={(valor) => muda(pericia.k, { p: valor })}
              />
              <Numero
                v={pericia.x}
                aria-label={`${pericia.k}: extra`}
                on={(valor) => muda(pericia.k, { x: valor })}
              />
              <b>{pericia.t}</b>
            </div>
          ) : (
            <LinhaDaPericia key={pericia.k} p={pericia} />
          ),
        )}
      </div>
      {!mostradas.length && <p className="dim">Nenhuma aqui.</p>}
    </section>
  );
}

function LinhaDaPericia({ p }: { p: Pericia }) {
  const { c, up, open } = useFicha();
  const { teste } = useRolagem();
  const [valor, bom, extremo] = niveis(p.t);
  return (
    <div className={`pe${p.oc ? ' oc' : ''}`}>
      <button
        className={`mk${p.m ? ' on' : ''}`}
        aria-pressed={!!p.m}
        aria-label={`Marcar ${p.k} para evoluir`}
        disabled={p.k === CREDITO || p.k === MYTHOS}
        onClick={() =>
          up('marca', (antes) => ({
            ...antes,
            sk: {
              ...antes.sk,
              [p.k]: { ...(antes.sk[p.k] ?? { o: 0, p: 0, x: 0 }), m: p.m ? undefined : 1 },
            },
          }))
        }
      />
      <button
        className="r"
        aria-label={`Rolar ${p.k}, ${valor}`}
        onClick={() => teste({ n: nomeNaEpoca(p.k, c.amb), k: valor, per: p.k })}
      >
        <span className="n">{nomeNaEpoca(p.k, c.amb)}</span>
        <b>{valor}</b>
        <small>
          {bom}
          <br />
          {extremo}
        </small>
      </button>
      <button
        className="inf"
        aria-label={`O que é ${p.k}`}
        title="O que é"
        onClick={() => open(<SobrePericia k={p.k} />)}
      >
        <Traco n="info" s={15} />
      </button>
    </div>
  );
}

function PontosDaOcupacao() {
  const { s, c, up, hb } = useFicha();
  const opcoes = c.oc?.f && c.oc.f !== 'e4' ? (c.oc.f.split('/') as Chave[]) : [];
  if (c.oc) {
    return (
      <div className="cd mb-3 grid gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span role="status">
            {'Ocupação: '}
            <b>{c.po - c.go}</b>
            {' de '}
            {c.po}
          </span>
          <span>
            {'Interesse: '}
            <b>{c.pi - c.gi}</b>
            {' de '}
            {c.pi}
          </span>
          {opcoes.length > 1 && (
            <span className="flex items-center gap-1">
              {'Conta com '}
              {opcoes.map((item) => (
                <button
                  key={item}
                  className={`b s${(s.f || opcoes.slice().sort((a, b) => s.a[b] - s.a[a])[0]) === item ? ' sel' : ''}`}
                  onClick={() => up('ocupação', (antes) => ({ ...antes, f: item }))}
                >
                  {item === 'apa' ? 'CAR' : item.toUpperCase()}
                </button>
              ))}
            </span>
          )}
          <span className="ml-auto flex gap-1.5">
            <button
              className="b s p"
              onClick={() => up('pontos', (antes) => distribuiPontos(antes, hb))}
            >
              Distribuir o resto
            </button>
            <button className="b s" onClick={() => up('pontos', limpaPontos)}>
              Limpar
            </button>
          </span>
        </div>
        {(c.oc.so > 0 || c.oc.li > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="dim text-[.88rem]">
              {c.oc.so ? `${c.oc.so} ${c.oc.so > 1 ? 'sociais' : 'social'}` : ''}
              {c.oc.so && c.oc.li ? ' e ' : ''}
              {c.oc.li ? `${c.oc.li} ${c.oc.li > 1 ? 'livres' : 'livre'}` : ''}
              {' à escolha:'}
            </span>
            {s.esc.map((pericia) => (
              <button
                key={pericia}
                className="b s sel"
                aria-label={`Tirar ${pericia}`}
                onClick={() =>
                  up('escolha', (antes) => ({
                    ...antes,
                    esc: antes.esc.filter((pericia2) => pericia2 !== pericia),
                  }))
                }
              >
                {pericia}
                {' ×'}
              </button>
            ))}
            {c.falta > 0 && (
              <select
                aria-label="Escolher perícia da ocupação"
                className="!w-auto"
                value=""
                onChange={(evento) =>
                  evento.target.value &&
                  up('escolha', (antes) => ({ ...antes, esc: [...antes.esc, evento.target.value] }))
                }
              >
                <option value="">Escolher ({c.falta})</option>
                {c.ps
                  .filter((pessoa) => !pessoa.oc && pessoa.k !== MYTHOS)
                  .map((pessoa) => (
                    <option key={pessoa.k}>{pessoa.k}</option>
                  ))}
              </select>
            )}
          </div>
        )}
        {c.av.map((aviso) => (
          <p key={aviso} className="av">
            {aviso}.
          </p>
        ))}
      </div>
    );
  } else {
    return (
      <p className="cd mb-3">
        Escolha a ocupação para eu contar os pontos. Você também pode preencher tudo à mão na coluna
        Extra.
      </p>
    );
  }
}

function SobrePericia({ k }: { k: string }) {
  const { c, hb, open, close } = useFicha();
  const { teste } = useRolagem();
  const pericia = c.P[k];
  const [valor, bom, extremo] = niveis(pericia?.t ?? 0);
  const criada = (hb.per ?? []).find((criada) => criada[0] === k);
  const parcelas = pericia
    ? [
        ['base', pericia.b],
        ['ocupação', pericia.o],
        ['interesse', pericia.p],
        ['extra e evolução', pericia.x],
      ].filter(([chave, nome], i) => nome || (!i && chave))
    : [];
  return (
    <Janela
      t={nomeNaEpoca(k, c.amb)}
      w={500}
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
              teste({ n: nomeNaEpoca(k, c.amb), k: valor, per: k });
            }}
          >
            {'Rolar '}
            {valor}
          </button>
        </>
      }
    >
      <p>{descricaoDaPericia(k, criada?.[2]) || 'Sem descrição ainda.'}</p>
      <div className="tri mt-4">
        <span>
          Normal<b>{valor}</b>
        </span>
        <span>
          Bom<b>{bom}</b>
        </span>
        <span>
          Extremo<b>{extremo}</b>
        </span>
      </div>
      <p className="dim mt-3">
        {parcelas.map(([nome, valor]) => `${nome} ${valor}`).join(' + ')}
        {' = '}
        {valor}
        {pericia?.oc ? '. É da sua ocupação.' : ''}
      </p>
    </Janela>
  );
}

export function CriadorDePericia({ p }: { p?: PericiaCriada }) {
  const { c, up, setHb, close } = useFicha();
  const [nome, setNome] = useState(p?.[0] ?? '');
  const [base, setBase] = useState(p?.[1] ?? 5);
  const [texto, setTexto] = useState(p?.[2] ?? '');
  const limpo = nome.trim();
  const repetida = limpo !== p?.[0] && !!c.P[limpo];
  const guarda = () => {
    setHb((mesa) => ({
      ...mesa,
      per: [
        ...(mesa.per ?? []).filter((criada) => criada[0] !== limpo && criada[0] !== p?.[0]),
        [limpo, base, texto.trim()],
      ],
    }));
    up('perícia', (antes) => {
      const sk = { ...antes.sk };
      if (p && p[0] !== limpo && sk[p[0]]) {
        sk[limpo] = sk[p[0]];
        delete sk[p[0]];
      }
      return {
        ...antes,
        sk: sk,
        esc: antes.esc.map((pericia) => (pericia === p?.[0] ? limpo : pericia)),
        ext: [...new Set([...antes.ext.filter((pericia) => pericia !== p?.[0]), limpo])],
      };
    });
    close();
  };
  return (
    <Janela
      t={p ? 'Editar perícia' : 'Criar perícia'}
      w={520}
      foot={
        <button className="b p" disabled={!limpo || repetida} onClick={guarda}>
          {p ? 'Guardar' : 'Guardar e pôr na ficha'}
        </button>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-2">
        <Campo l="Nome">
          <Texto v={nome} on={setNome} placeholder="Ex.: Ler Runas" />
        </Campo>
        <Campo l="Base (%)">
          <Numero v={base} max={99} on={setBase} />
        </Campo>
        <Campo l="O que ela faz" className="col-span-2">
          <Texto area rows={3} v={texto} on={setTexto} />
        </Campo>
      </div>
      {repetida && <p className="av mt-2">Já existe uma com esse nome.</p>}
      <p className="dim mt-3 text-[.9rem]">
        Fica guardada na sua mesa e pode ir para outras fichas.
      </p>
    </Janela>
  );
}

function MaisUmaPericia() {
  const { s, c, hb, up, close, open } = useFicha();
  const [tipo, setTipo] = useState('Arte e Ofício');
  const [qual, setQual] = useState('');
  const nome = `${tipo} (${qual.trim()})`;
  const poe = (nome: string) => {
    up('perícia', (antes) => ({ ...antes, ext: [...new Set([...antes.ext, nome])] }));
    close();
  };
  const daMesa = (hb.per ?? []).filter((criada) => !c.P[criada[0]]);
  return (
    <Janela
      t="Mais uma perícia"
      w={560}
      foot={
        <>
          <button className="b mr-auto" onClick={() => open(<CriadorDePericia />)}>
            Criar do zero
          </button>
          <button className="b p" disabled={!qual.trim() || !!c.P[nome]} onClick={() => poe(nome)}>
            Pôr na ficha
          </button>
        </>
      }
    >
      {daMesa.length > 0 && (
        <>
          <p className="lab">Da sua mesa</p>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {daMesa.map((criada) => (
              <button key={criada[0]} className="b s" onClick={() => poe(criada[0])}>
                {criada[0]} {criada[1]}
              </button>
            ))}
          </div>
        </>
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
        {ESPECIALIDADES[tipo][1].map((item) => (
          <button
            key={item}
            className={`b s${qual === item ? ' sel' : ''}`}
            onClick={() => setQual(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {qual.trim() && (
        <p className="dim mt-3">
          {'Começa em '}
          {baseDaPericia(nome, s.a, c.amb)}
          {'. '}
          {descricaoDaPericia(nome)}
        </p>
      )}
    </Janela>
  );
}
