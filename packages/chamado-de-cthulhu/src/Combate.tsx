import type { Arma } from './tipos';
import { useState } from 'react';
import { SofrerDano } from './Barras';
import { Bonus, useRolagem } from './Rolagem';
import { ARMAS, armaNova } from './equipamento';
import { serveNaEpoca } from './ocupacoes';
import { BRIGA, baseDaPericia } from './pericias';
import { niveis, novoId } from './regras';
import { REGRAS } from './textos';
import {
  BotaoIcone,
  Busca,
  Campo,
  Figura,
  Janela,
  Numero,
  Painel,
  Texto,
  acha,
  useFicha,
} from './ui';

export function Combate() {
  const { s, c, up, open } = useFicha();
  const { teste } = useRolagem();
  const soco = {
    id: 'soco',
    n: 'Desarmado',
    sk: BRIGA,
    d: '1d3+DX',
    al: 'Toque',
    at: '1',
    mu: 0,
    mm: 0,
    df: 0,
    im: false,
    s: 0,
    eq: true,
  };
  const muda = (id: string, parte: Partial<Arma>) =>
    up('arma', (antes) => ({
      ...antes,
      armas: antes.armas.map((arma) => (arma.id === id ? { ...arma, ...parte } : arma)),
    }));
  return (
    <div className="g2">
      <div className="grid gap-4">
        <section className="pan">
          <div className="pt">
            <h2>Armas</h2>
            <Bonus />
            <button className="b s p" onClick={() => open(<PegarArma />)}>
              Pegar
            </button>
          </div>
          <div className="grid gap-3">
            {[soco, ...s.armas].map((arma) => {
              const pontos = c.P[arma.sk]?.t ?? baseDaPericia(arma.sk, s.a, c.amb);
              const [valor, bom, extremo] = niveis(pontos);
              const b = arma.mm > 0 && arma.mu <= 0;
              return (
                <div key={arma.id} className="ar">
                  <span className="ari">
                    <Figura
                      n={
                        /machad/i.test(arma.sk)
                          ? 'machado'
                          : /espada|lança/i.test(arma.sk)
                            ? 'espada'
                            : /Arco/.test(arma.sk)
                              ? 'arco'
                              : /Pistolas/.test(arma.sk)
                                ? 'arma'
                                : /Rifles|Subm/.test(arma.sk)
                                  ? 'rifle'
                                  : arma.sk === 'Arremessar'
                                    ? 'granada'
                                    : arma.id === 'soco'
                                      ? 'briga'
                                      : 'faca'
                      }
                      s={40}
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
                    <p className="dim text-[.86rem]">
                      {arma.sk}
                      {arma.al && `, ${arma.al}`}
                      {', '}
                      {arma.at}
                      {' por rodada'}
                      {arma.df ? `, defeito ${arma.df}` : ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <button
                        className="b s p"
                        disabled={b}
                        onClick={() => {
                          teste({
                            n: arma.n,
                            k: pontos,
                            per: c.P[arma.sk] ? arma.sk : undefined,
                            dano: /\d/.test(arma.d)
                              ? { f: arma.d, im: arma.im, n: arma.n }
                              : undefined,
                            df: arma.df || undefined,
                          });
                          if (arma.mm) {
                            muda(arma.id, { mu: Math.max(0, arma.mu - 1) });
                          }
                        }}
                      >
                        {'Atacar '}
                        {valor}
                      </button>
                      <span className="tg">
                        {bom}
                        {' / '}
                        {extremo}
                      </span>
                      <span className="tg">
                        {arma.d
                          .replace('+DX/2', c.dx === '0' ? '' : ` + metade de ${c.dx}`)
                          .replace(
                            '+DX',
                            c.dx === '0' ? '' : c.dx[0] === '-' ? ` ${c.dx}` : `+${c.dx}`,
                          )}
                      </span>
                      {arma.mm > 0 && (
                        <span className="tg mun">
                          <button
                            aria-label="Tirar uma bala"
                            onClick={() => muda(arma.id, { mu: Math.max(0, arma.mu - 1) })}
                          >
                            −
                          </button>
                          {arma.mu}/{arma.mm}
                          <button
                            aria-label="Pôr uma bala"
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
      </div>
      <div className="grid gap-4">
        <Painel t="Corpo">
          <div className="kv">
            <span>
              Movimento<b>{c.mov}</b>
            </span>
            <span>
              Dano extra<b>{c.dx === '0' ? 'nenhum' : c.dx}</b>
            </span>
            <span>
              Corpo<b>{c.corpo}</b>
            </span>
            <span>
              Proteção<b>{c.prot}</b>
            </span>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              className="b"
              onClick={() => teste({ n: 'Esquivar', k: c.P.Esquivar?.t ?? 0, per: 'Esquivar' })}
            >
              {'Esquivar '}
              {c.P.Esquivar?.t}
            </button>
            <button
              className="b"
              onClick={() =>
                teste({
                  n: 'Revidar',
                  k: c.P[BRIGA]?.t ?? 25,
                  per: BRIGA,
                  dano: { f: '1d3+DX', im: false, n: '' },
                })
              }
            >
              {'Revidar '}
              {c.P[BRIGA]?.t}
            </button>
            <button className="b" onClick={() => open(<SofrerDano />)}>
              Sofrer dano
            </button>
          </div>
        </Painel>
        <Painel t="Combate em poucas linhas">
          {REGRAS.slice(9).map(([nome, texto]) => (
            <p key={nome} className="mb-2 dim2">
              <b>{nome}.</b> {texto}
            </p>
          ))}
        </Painel>
      </div>
    </div>
  );
}

function PegarArma() {
  const { c, up, close, open } = useFicha();
  const [busca, setBusca] = useState('');
  const [todas, setTodas] = useState(false);
  const achadas = ARMAS.filter(
    (arma) =>
      (todas ||
        serveNaEpoca(arma.e, c.amb.k) ||
        (c.amb.mesa && serveNaEpoca(arma.e, c.amb.base ?? 'mod'))) &&
      acha(busca, arma.n, arma.sk),
  );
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
        {achadas.map((achada) => (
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
              <span className="block dim2 text-[.88rem]">
                {achada.sk}
                {'. Dano '}
                {achada.d.replace('DX', 'dano extra')}
                {', '}
                {achada.al}
                {achada.mu > 1 ? `, ${achada.mu} tiros` : ''}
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
      sk: BRIGA,
      d: '1d6+DX',
      al: 'Toque',
      at: '1',
      mu: 0,
      mm: 0,
      df: 0,
      im: false,
      s: 1,
      eq: true,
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
            {[
              ...new Set([
                arma.sk,
                ...c.ps
                  .map((pessoa) => pessoa.k)
                  .filter((pessoa) => /^(Lutar|Armas|Arremessar|Arco)/.test(pessoa)),
              ]),
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Campo>
        <Campo l="Dano (DX é o dano extra)">
          <Texto v={arma.d} on={(valor) => muda({ d: valor })} />
        </Campo>
        <Campo l="Alcance">
          <Texto v={arma.al} on={(valor) => muda({ al: valor })} />
        </Campo>
        <Campo l="Ataques por rodada">
          <Texto v={arma.at} on={(valor) => muda({ at: valor })} />
        </Campo>
        <Campo l="Munição">
          <Numero v={arma.mm} on={(valor) => muda({ mm: valor, mu: valor })} />
        </Campo>
        <Campo l="Defeito (0 se não tem)">
          <Numero v={arma.df} max={100} on={(valor) => muda({ df: valor })} />
        </Campo>
        <Campo l="Espaços">
          <Numero v={arma.s} on={(valor) => muda({ s: valor })} />
        </Campo>
        <label className="col-span-2 flex items-center gap-2">
          <input
            type="checkbox"
            checked={arma.im}
            onChange={(evento) => muda({ im: evento.target.checked })}
          />
          Perfura (soma outra rolagem no extremo)
        </label>
      </div>
    </Janela>
  );
}
