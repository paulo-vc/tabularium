import type { Ocupacao } from './tipos';
import { useState } from 'react';
import { Criador } from './Criador';
import { OCUPACOES, existeEm } from './ocupacoes';
import { ANTINATURAL, ESPECIALIDADES, PERICIAS } from './pericias';
import { chaveDaEpoca } from './regras';
import { BotaoIcone, Busca, Campo, Janela, Numero, Texto, acha, useFicha } from './ui';

export const ResumoDaOcupacao = ({ o }: { o: Ocupacao }) => (
  <span>
    <b className="fd text-[1.08rem]">{o.n}</b>
    <span className="block dim2">{o.x}</span>
    <span className="block dim text-[.86rem] mt-1">
      {o.sk.map(([nome, valor]) => `${nome} ${valor}`).join(', ')}
      {o.q ? `. Escolhe ${o.q}` : ''}
      {'. '}
      {o.l} {o.l === 1 ? 'laço' : 'laços'}.
    </span>
  </span>
);

export function EscolhaDeOcupacao({ g }: { g?: boolean }) {
  const { s, c, hb, up, close, open } = useFicha();
  const [busca, setBusca] = useState('');
  const volta = () => (g ? open(<Criador ini={1} />) : close());
  return (
    <Janela
      t="Profissão"
      w={860}
      on={volta}
      foot={
        <button className="b mr-auto" onClick={() => open(<CriadorDeOcupacao g={g} />)}>
          Criar profissão
        </button>
      }
    >
      <div className="mb-3">
        <Busca v={busca} on={setBusca} />
      </div>
      <div className="grid gap-1.5 md:grid-cols-2">
        {[...hb.pro, ...OCUPACOES]
          .filter(
            (item) =>
              (item.h || existeEm(item.e, chaveDaEpoca(c.op))) &&
              acha(busca, item.n, item.x, item.sk.map((pericia) => pericia[0]).join(' ')),
          )
          .map((achada) => (
            <button
              key={achada.n}
              className={`opt${s.prof === achada.n ? ' sel' : ''}`}
              onClick={() => {
                up('profissão', (antes) => ({ ...antes, prof: achada.n, esc: [] }));
                volta();
              }}
            >
              <ResumoDaOcupacao o={achada} />
            </button>
          ))}
      </div>
    </Janela>
  );
}

type Lista = [string, number][];
/** As perícias de uma lista da profissão, cada uma com o valor dela. */
const ListaDePericias = ({ l, v, on }: { l: string; v: Lista; on: (nova: Lista) => void }) => (
  <div>
    <p className="lab">{l}</p>
    <div className="grid sm:grid-cols-2 gap-1.5">
      {v.map(([nome, valor], i) => (
        <div key={nome} className="flex items-center gap-1.5 cd !py-1">
          <span className="flex-1 min-w-0">{nome}</span>
          <Numero
            className="!w-14"
            aria-label={`${nome} (%)`}
            v={valor}
            max={90}
            on={(novo) => on(v.map((item, i2) => (i === i2 ? [nome, novo] : item)))}
          />
          <BotaoIcone n="x" t={`Tirar ${nome}`} on={() => on(v.filter((_, i2) => i2 !== i))} />
        </div>
      ))}
    </div>
  </div>
);

export function CriadorDeOcupacao({ v, g }: { g?: boolean; v?: Ocupacao }) {
  const { c, setHb, up, open } = useFicha();
  const [nova, setNova] = useState<Ocupacao>(
    v ?? { n: '', e: '*', x: '', l: 3, sk: [], q: 0, op: [], h: 1 },
  );
  const muda = (parte: Partial<Ocupacao>) => setNova({ ...nova, ...parte });
  const [pericia, setPericia] = useState('');
  /** Os pontos acima da base. */
  const gastos = nova.sk.reduce(
    (soma, [nome, valor]) => soma + valor - (PERICIAS.find(([dela]) => dela === nome)?.[1] ?? 0),
    0,
  );
  const livres = [
    ...new Set([
      ...c.ps.map((pessoa) => pessoa.k),
      ...Object.entries(ESPECIALIDADES).flatMap(([chave, valor]) =>
        valor[0].map((item) => `${chave} (${item})`),
      ),
    ]),
  ].filter(
    (item) =>
      item !== ANTINATURAL &&
      !nova.sk.some((pericia) => pericia[0] === item) &&
      !nova.op.some((item2) => item2[0] === item),
  );
  return (
    <Janela
      t={v ? 'Editar profissão' : 'Criar profissão'}
      w={720}
      on={() => open(v ? null : <EscolhaDeOcupacao g={g} />)}
      foot={
        <button
          className="b p"
          disabled={!nova.n.trim() || !nova.sk.length}
          onClick={() => {
            setHb((mesa) => ({
              ...mesa,
              pro: [
                ...mesa.pro.filter((ocupacao) => ocupacao.n !== nova.n && ocupacao.n !== v?.n),
                nova,
              ],
            }));
            up('profissão', (antes) =>
              v && antes.prof !== v.n ? antes : { ...antes, prof: nova.n, esc: v ? antes.esc : [] },
            );
            open(g ? <Criador ini={1} /> : null);
          }}
        >
          Guardar
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid grid-cols-[minmax(0,1fr)_80px_80px] gap-2">
          <Campo l="Nome">
            <Texto v={nova.n} on={(valor) => muda({ n: valor })} />
          </Campo>
          <Campo l="Laços">
            <Numero v={nova.l} max={8} on={(l) => muda({ l })} />
          </Campo>
          <Campo l="Escolhe">
            <Numero v={nova.q} max={8} on={(q) => muda({ q })} />
          </Campo>
          <Campo l="Em uma frase" className="col-span-3">
            <Texto v={nova.x} on={(valor) => muda({ x: valor })} />
          </Campo>
        </div>
        <ListaDePericias
          l={`Perícias fixas, ${gastos} pontos acima da base`}
          v={nova.sk}
          on={(sk) => muda({ sk })}
        />
        <ListaDePericias l="Para escolher" v={nova.op} on={(op) => muda({ op })} />
        <div className="flex flex-wrap gap-1.5">
          <select
            aria-label="Perícia"
            className="flex-1 !w-auto min-w-[180px]"
            value={pericia}
            onChange={(evento) => setPericia(evento.target.value)}
          >
            <option value="">Perícia</option>
            {livres.map((nome) => (
              <option key={nome}>{nome}</option>
            ))}
          </select>
          <button
            className="b"
            disabled={!pericia}
            onClick={() => {
              muda({ sk: [...nova.sk, [pericia, 40]] });
              setPericia('');
            }}
          >
            Fixa
          </button>
          <button
            className="b"
            disabled={!pericia}
            onClick={() => {
              muda({ op: [...nova.op, [pericia, 40]] });
              setPericia('');
            }}
          >
            À escolha
          </button>
        </div>
        <p className="dim text-[.9rem]">As prontas ficam entre 250 e 400 pontos acima da base.</p>
      </div>
    </Janela>
  );
}
