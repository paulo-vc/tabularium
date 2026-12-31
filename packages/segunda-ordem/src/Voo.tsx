/* Altura de quem voa, na cena do mestre. */
import { Info, Seg, useApp } from './ui';
import { acha } from './gente';
import { perde } from './teste';
import { rolaT } from './Rolar';
import { som } from './som';
import type { C, Mesa, Pt } from './tipos';
export const ALT = ['Chão', 'Baixo', 'Médio', 'Alto'] as const;
const QU = [
  'Todo mundo alcança.',
  'De perto, só pulando (Atletismo, DT 9) ou com arma comprida.',
  'Só ataque à distância e ritual.',
  'Só ataque à distância e ritual, de longe.',
];
/** Leva gente embora, como o Noturno. */
export const leva = (c: C | null) => !!c && c.ac.some((q) => /^Rapto/i.test(q.n));
export const voa = (c: C | null) =>
  leva(c) || (!!c && [...c.hab, ...c.ac].some((q) => /^Voo\b|^Voar\b/i.test(q.n)));
/** Um golpe que passou faz quem rapta descer um degrau. */
export const desce = (p: Pt): Partial<Pt> =>
  leva(p.cr) && (p.al ?? 0) > 0 && !p.su
    ? { al: p.al! - 1, ...(p.al === 1 ? { lev: '' } : {}) }
    : {};
export const VooR = () => (
  <div className="ric">
    <p>Quem voa fica em uma de quatro alturas. Cada uma vale um alcance:</p>
    <ul>
      <li>
        <b>Chão.</b> Todo mundo alcança.
      </li>
      <li>
        <b>Baixo.</b> Alcance curto. De perto, só com arma comprida ou pulando:{' '}
        <b>Atletismo, DT 9</b>, antes do ataque.
      </li>
      <li>
        <b>Médio.</b> Alcance médio. Só ataque à distância e ritual.
      </li>
      <li>
        <b>Alto.</b> Alcance longo. Só ataque à distância e ritual, com a dificuldade normal de
        longe.
      </li>
    </ul>
    <p>
      <b>Subir e descer.</b> Uma altura por rodada, no lugar do movimento. Descer de uma vez é
      livre.
    </p>
    <p>
      <b>Cair.</b> Perde <b>1d6 PV por altura</b>: Baixo 1d6, Médio 2d6, Alto 3d6.{' '}
      <b>Acrobacia, DT 9</b>, corta pela metade. Quem cai fica <b>caído</b>.
    </p>
    <p>
      <b>Derrubar.</b> Um <b>crítico</b> à distância, ou o ponto fraco da criatura, faz ela descer
      uma altura. Se ela perder o voo, cai.
    </p>
    <h3>Quando leva alguém</h3>
    <p>É o caso do Noturno. A luta vira uma corrida:</p>
    <ol>
      <li>
        Ele agarra a pessoa e sobe para <b>Baixo</b>.
      </li>
      <li>
        Na rodada seguinte, <b>Médio</b>. Na outra, <b>Alto</b>.
      </li>
      <li>
        Se continuar em Alto por mais uma rodada, <b>some com ela</b>.
      </li>
    </ol>
    <p>
      Aqui, <b>qualquer ataque que acerta</b> faz ele descer uma altura, não só o crítico. No chão,
      ele larga a pessoa.
    </p>
    <p>
      Quem está preso pode se soltar na própria ação, com <b>Luta ou Acrobacia</b> contra a Luta
      dele. Mas cai de onde estiver.
    </p>
    <p>
      <b>Se ele sumir</b>, a pessoa não morre: ela vira a próxima cena. O mestre decide onde ela
      acorda.
    </p>
  </div>
);
export function Voo({ p }: { p: Pt }) {
  const app = useApp(),
    { mesa, setMesa, toast, open } = app,
    al = p.al ?? 0,
    L = leva(p.cr),
    v = mesa.pt.find((q) => q.id === p.lev),
    M = (o: Partial<Pt>) =>
      setMesa((m: Mesa) => ({ ...m, pt: m.pt.map((q) => (q.id === p.id ? { ...q, ...o } : q)) }));
  const cai = (q: Pt, eu: boolean) => {
    som('dado');
    const n = rolaT(`${al}d6`, 'Queda'),
      { f, grava } = acha(app, q);
    if (f) grava(perde(f, 'pv', n));
    else
      setMesa((m) => ({
        ...m,
        pt: m.pt.map((z) => (z.id === q.id ? { ...z, pv: Math.max(0, z.pv - n) } : z)),
      }));
    M(eu ? { al: 0, lev: '' } : { lev: '' });
    toast(`${q.n} caiu e perdeu ${n} PV`);
  };
  if (p.su)
    return (
      <div className="voo">
        <p>
          <b>Sumiu</b>
          {v ? ` com ${v.n}` : ''}.
        </p>
        <button type="button" className="lk" onClick={() => M({ su: false })}>
          Desfazer
        </button>
      </div>
    );
  return (
    <div className="voo">
      <div className="lin ali">
        <span className="lab">Altura</span>
        <button
          type="button"
          className="lk"
          onClick={() =>
            open(
              <Info t="Como funciona o voo">
                <VooR />
              </Info>,
            )
          }
        >
          Como funciona
        </button>
        <Seg
          o={ALT.map((n, i) => [String(i), n] as const)}
          v={String(al)}
          on={(z) => M({ al: Number(z), ...(z === '0' ? { lev: '' } : {}) })}
        />
      </div>
      <p className="di">
        {QU[al]}
        {al > 0 ? ` A queda causa ${al}d6.` : ''}
        {L && al > 0 ? ' Cada ataque que acerta faz descer um.' : ''}
      </p>
      {L && (
        <label className="fd">
          <span className="lab">Levando</span>
          <select
            value={p.lev ?? ''}
            onChange={(e) =>
              M({ lev: e.target.value, ...(e.target.value && !al ? { al: 1 } : {}) })
            }
          >
            <option value="">Ninguém</option>
            {mesa.pt
              .filter((q) => !q.cr && q.pv > 0)
              .map((q) => (
                <option key={q.id} value={q.id}>
                  {q.n}
                </option>
              ))}
          </select>
        </label>
      )}
      <div className="lin">
        {al < 3 ? (
          <button type="button" className="b s" onClick={() => M({ al: al + 1 })}>
            Subir
          </button>
        ) : L && v ? (
          <button type="button" className="b s" onClick={() => M({ su: true })}>
            Sumir com {v.n}
          </button>
        ) : null}
        {al > 0 && v && (
          <button type="button" className="b s" onClick={() => cai(v, false)}>
            Soltar {v.n}
          </button>
        )}
        {al > 0 && (
          <button type="button" className="b s" onClick={() => cai(p, true)}>
            Derrubar
          </button>
        )}
      </div>
    </div>
  );
}
