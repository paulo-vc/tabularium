/* O que derrota a criatura: Enigma de Medo, Exorcismo, ou o nome que a pessoa quiser. */
import { ICR } from './prontos';
import { nomeEn, type C } from './tipos';
import { Rich } from './Habs';
import { Fd, Tx } from './ui';
const NOM = ['Enigma de Medo', 'Exorcismo', 'Banimento'];
export function Vence({ c, m }: { c: C; m: (o: Partial<C>) => void }) {
  const n = nomeEn(c);
  return (
    <div className="grid gap-3">
      <div>
        <p className="lab">Como chamar</p>
        <div className="lin">
          {NOM.map((q) => (
            <button
              key={q}
              type="button"
              className={`b s${n === q ? ' sel' : ''}`}
              aria-pressed={n === q}
              onClick={() => m({ enn: q })}
            >
              {q}
            </button>
          ))}
        </div>
      </div>
      <Fd l="Ou outro nome">
        <Tx
          v={NOM.includes(c.enn) ? '' : c.enn}
          on={(enn) => m({ enn })}
          placeholder={n}
          maxLength={40}
        />
      </Fd>
      <p className="di">
        O que faz ela parar, sumir ou poder morrer. Os agentes precisam descobrir.
      </p>
      <Rich v={c.en} on={(en) => m({ en })} />
      <div className="lin">
        {ICR.en.map((q) => (
          <button key={q} type="button" className="ch" onClick={() => m({ en: q })}>
            {q.replace(/\*/g, '')}
          </button>
        ))}
      </div>
    </div>
  );
}
