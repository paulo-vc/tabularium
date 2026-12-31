import type { Epoca, Ocupacao } from './tipos';
import { useState } from 'react';
import { Criador } from './Criador';
import { EPOCAS } from './epocas';
import { OCUPACOES, serveNaEpoca } from './ocupacoes';
import { CREDITO, MYTHOS } from './pericias';
import { Busca, Campo, Janela, Numero, Texto, acha, useFicha } from './ui';

export function EscolhaDeOcupacao({ g }: { g?: boolean }) {
  const { s, c, hb, up, close, open } = useFicha();
  const volta = () => (g ? open(<Criador ini={2} />) : close());
  const [busca, setBusca] = useState('');
  const [todas, setTodas] = useState(false);
  const achadas = [...hb.oc, ...OCUPACOES].filter(
    (ocupacao) =>
      (todas ||
        ocupacao.h ||
        serveNaEpoca(ocupacao.e, c.amb.k) ||
        (!EPOCAS.some((epoca) => epoca.k === c.amb.k) && serveNaEpoca(ocupacao.e, 'mod'))) &&
      acha(busca, ocupacao.n, ocupacao.x, ocupacao.sk.join(' ')),
  );
  return (
    <Janela
      t="Ocupação"
      w={820}
      on={volta}
      foot={
        <>
          <button className="b mr-auto" onClick={() => open(<CriadorDeOcupacao g={g} />)}>
            Criar ocupação
          </button>
          <button
            className="b"
            onClick={() => {
              up('ocupação', (antes) => ({ ...antes, oc: '', esc: [], f: '' }));
              volta();
            }}
          >
            Sem ocupação
          </button>
        </>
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
      <div className="grid gap-1.5 md:grid-cols-2">
        {achadas.map((achada) => (
          <button
            key={achada.n}
            className={`opt${s.oc === achada.n ? ' sel' : ''}`}
            onClick={() => {
              up('ocupação', (antes) => ({ ...antes, oc: achada.n, esc: [], f: '' }));
              volta();
            }}
          >
            <ResumoDaOcupacao o={achada} a={c.amb} />
          </button>
        ))}
      </div>
      {!achadas.length && <p className="dim">Nada com essa busca.</p>}
    </Janela>
  );
}

export const ResumoDaOcupacao = ({ o, a }: { o: Ocupacao; a: Epoca }) => (
  <span>
    <b className="fd text-[1.05rem]">{o.n}</b>
    {o.h ? <small className="dim">{' da mesa'}</small> : null}
    <span className="block dim2">{o.x}</span>
    <span className="block dim text-[.84rem] mt-1">
      {[
        ...new Set(
          o.sk.map((pericia) => {
            let atual = pericia;
            for (let i = 0; i < 3 && a.tira.includes(atual) && a.troca?.[atual]; i++) {
              atual = a.troca[atual];
            }
            return atual;
          }),
        ),
      ].join(', ')}
      {o.so ? `, ${o.so} social${o.so > 1 ? ' (x2)' : ''}` : ''}
      {o.li ? ` e ${o.li} à escolha` : ''}
      {'. Crédito '}
      {o.cr[0]}
      {' a '}
      {o.cr[1]}.
    </span>
  </span>
);

export function CriadorDeOcupacao({ g, v }: { g?: boolean; v?: Ocupacao }) {
  const { c, setHb, up, open } = useFicha();
  const [nova, setNova] = useState<Ocupacao>(
    v ?? { n: '', e: '*', sk: [], so: 0, li: 2, cr: [9, 40], f: 'e4', x: '', h: 1 },
  );
  const muda = (parte: Partial<Ocupacao>) => setNova({ ...nova, ...parte });
  return (
    <Janela
      t={v ? 'Editar ocupação' : 'Criar ocupação'}
      w={680}
      on={() => open(v ? null : <EscolhaDeOcupacao g={g} />)}
      foot={
        <button
          className="b p"
          disabled={!nova.n.trim()}
          onClick={() => {
            setHb((mesa) => ({
              ...mesa,
              oc: [
                ...mesa.oc.filter((ocupacao) => ocupacao.n !== nova.n && ocupacao.n !== v?.n),
                nova,
              ],
            }));
            up('ocupação', (antes) =>
              v && antes.oc !== v.n
                ? antes
                : { ...antes, oc: nova.n, esc: v ? antes.esc : [], f: '' },
            );
            open(g ? <Criador ini={2} /> : null);
          }}
        >
          {v ? 'Guardar' : 'Guardar e usar'}
        </button>
      }
    >
      <div className="grid sm:grid-cols-2 gap-2">
        <Campo l="Nome">
          <Texto v={nova.n} on={(valor) => muda({ n: valor })} />
        </Campo>
        <Campo l="Pontos">
          <select value={nova.f} onChange={(evento) => muda({ f: evento.target.value })}>
            <option value="e4">EDU x4</option>
            {['des', 'for', 'apa', 'pod', 'des/for', 'apa/des', 'apa/pod'].map((item) => (
              <option key={item} value={item}>
                {'EDU x2 + '}
                {item.replace('apa', 'car').toUpperCase().replace('/', ' ou ')}
                {' x2'}
              </option>
            ))}
          </select>
        </Campo>
        <Campo l="Em uma frase" className="sm:col-span-2">
          <Texto v={nova.x} on={(valor) => muda({ x: valor })} />
        </Campo>
        <Campo l="Crédito mínimo">
          <Numero v={nova.cr[0]} max={99} on={(valor) => muda({ cr: [valor, nova.cr[1]] })} />
        </Campo>
        <Campo l="Crédito máximo">
          <Numero v={nova.cr[1]} max={99} on={(valor) => muda({ cr: [nova.cr[0], valor] })} />
        </Campo>
        <Campo l="Sociais à escolha">
          <Numero v={nova.so} max={4} on={(valor) => muda({ so: valor })} />
        </Campo>
        <Campo l="Livres à escolha">
          <Numero v={nova.li} max={8} on={(valor) => muda({ li: valor })} />
        </Campo>
      </div>
      <p className="lab mt-3">Perícias fixas ({nova.sk.length})</p>
      <div className="flex flex-wrap gap-1.5">
        {c.ps
          .filter((pessoa) => pessoa.k !== CREDITO && pessoa.k !== MYTHOS)
          .map((pessoa) => (
            <button
              key={pessoa.k}
              className={`b s${nova.sk.includes(pessoa.k) ? ' sel' : ''}`}
              aria-pressed={nova.sk.includes(pessoa.k)}
              onClick={() =>
                muda({
                  sk: nova.sk.includes(pessoa.k)
                    ? nova.sk.filter((pericia) => pericia !== pessoa.k)
                    : [...nova.sk, pessoa.k],
                })
              }
            >
              {pessoa.k}
            </button>
          ))}
      </div>
    </Janela>
  );
}
