/* Um item por inteiro: o que faz, como ele é e o que cada palavra da regra quer dizer. */
import { descDe, termos } from './descr';
import { perK, type F, type It } from './tipos';
import { Mod, Ric, cvar, useApp } from './ui';
import { Selo, corDe } from './Elem';
import { Rolar } from './Rolar';
import { bonusDe } from './Cartao';
const pericia = (x: string) => (/fogo|distância/.test(x) ? 'pont' : 'luta');
export const Corpo = ({ q }: { q: Pick<It, 'n' | 'x' | 'd'> }) => {
  const d = descDe(q),
    t = termos(q.x);
  return (
    <>
      {d.trim() && <p>{d}</p>}
      {t.length > 0 && (
        <dl className="tmo">
          {t.map(([n, x]) => (
            <div key={n}>
              <dt>{n}</dt>
              <dd>{x}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
};
export function VerItem({ q }: { q: It }) {
  const { f, open, close, edita } = useApp(),
    b = bonusDe(q.x);
  return (
    <Mod
      t={q.n || 'Item'}
      w={560}
      foot={
        <>
          <button
            className="b"
            onClick={() => {
              close();
              edita('itens');
            }}
          >
            Mudar
          </button>
          {b !== null && (
            <button
              className="b p gr"
              onClick={() => open(<Rolar p={pericia(q.x)} nome={q.n} bonus={b} />)}
            >
              Atacar, {perK(f as F, pericia(q.x)).n}
            </button>
          )}
        </>
      }
    >
      <div className="ric vit">
        {q.u && <img src={q.u} alt="" />}
        {q.x && (
          <p>
            <Ric t={`*${q.x[0].toUpperCase()}${q.x.slice(1)}*`} />
          </p>
        )}
        {q.cu && <Ric t={`*Cobra:* ${q.cu}`} />}
        <Corpo q={q} />
        {q.el && (
          <p className="lin" style={cvar(corDe(q.el))}>
            <Selo e={q.el} s={34} />
            <b className="ca">{q.el}</b>
          </p>
        )}
        <p className="di">
          Ocupa {q.e} {q.e === 1 ? 'espaço' : 'espaços'}.
        </p>
      </div>
    </Mod>
  );
}
/** A mochila, aberta pela folha. */
export function Mochila() {
  const { f: f0, open, close, edita } = useApp(),
    f = f0!;
  return (
    <Mod
      t="Itens"
      w={560}
      foot={
        <button
          className="b"
          onClick={() => {
            close();
            edita('itens');
          }}
        >
          Mudar itens
        </button>
      }
    >
      <div className="opl um">
        {f.it.map((q) => (
          <button key={q.id} className="coi" onClick={() => open(<VerItem q={q} />)}>
            {q.u ? <img src={q.u} alt="" /> : q.el ? <Selo e={q.el} s={40} /> : null}
            <span>
              <b>{q.n || 'Item'}</b>
              <small>{(q.x || descDe(q)).replace(/\*/g, '').replace(/\[(\d+)\]/g, 'd$1')}</small>
            </span>
          </button>
        ))}
        {!f.it.length && <p className="di">Mochila vazia.</p>}
      </div>
    </Mod>
  );
}
