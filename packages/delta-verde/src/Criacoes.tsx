import type { Criado } from './tipos';
import { confirma } from './Confirmacao';
import { CriadorDeEpoca } from './TelaDeEpocas';
import { CriadorDeOcupacao } from './TelaDeOcupacoes';
import { CriadorDePericia } from './TelaDePericias';
import { BotaoIcone, useFicha } from './ui';

interface DaLinha {
  n: string;
  x: string;
  ed?: () => void;
  ap: () => void;
}
const Linha = ({ n, x, ed, ap }: DaLinha) => (
  <div className="it flex items-center gap-2">
    <div className="flex-1 min-w-0">
      <b>{n}</b>
      <p className="dim text-[.88rem]">{x}</p>
    </div>
    {ed && (
      <button className="b s" onClick={ed}>
        Editar
      </button>
    )}
    <BotaoIcone n="x" t={`Apagar ${n}`} on={ap} />
  </div>
);
const Titulo = ({ t, novo, on }: { t: string; novo: string; on: () => void }) => (
  <div className="flex items-center gap-2">
    <h3 className="fd text-[1.2rem] flex-1">{t}</h3>
    <button className="b s p" onClick={on}>
      {novo}
    </button>
  </div>
);

export function Criacoes() {
  const { hb, setHb, open } = useFicha();
  const apaga = async (nome: string, tira: (mesa: Criado) => Criado) => {
    if (
      await confirma({
        title: `Apagar ${nome}?`,
        message: 'As fichas que usam perdem essa criação.',
        confirmLabel: 'Apagar',
        danger: true,
      })
    ) {
      setHb(tira);
    }
  };
  return (
    <div className="grid gap-5">
      <p className="dim2">
        Vale para todas as suas fichas neste aparelho e vai junto no JSON de quem usa.
      </p>
      <div>
        <Titulo t="Profissões" novo="Criar profissão" on={() => open(<CriadorDeOcupacao />)} />
        {hb.pro.map((uma) => (
          <Linha
            key={uma.n}
            n={uma.n}
            x={`${uma.sk.length} fixas, ${uma.l} laços`}
            ed={() => open(<CriadorDeOcupacao v={uma} />)}
            ap={() =>
              apaga(uma.n, (mesa) => ({ ...mesa, pro: mesa.pro.filter(({ n }) => n !== uma.n) }))
            }
          />
        ))}
      </div>
      <div>
        <Titulo t="Perícias" novo="Criar perícia" on={() => open(<CriadorDePericia />)} />
        {hb.per.map((uma) => (
          <Linha
            key={uma[0]}
            n={uma[0]}
            x={`Base ${uma[1]}. ${uma[2]}`}
            ed={() => open(<CriadorDePericia p={uma} />)}
            ap={() =>
              apaga(uma[0], (mesa) => ({ ...mesa, per: mesa.per.filter(([n]) => n !== uma[0]) }))
            }
          />
        ))}
      </div>
      <div>
        <Titulo t="Épocas" novo="Criar época" on={() => open(<CriadorDeEpoca />)} />
        {hb.op.map((uma) => (
          <Linha
            key={uma.k}
            n={uma.n}
            x={uma.ano}
            ap={() =>
              apaga(uma.n, (mesa) => ({ ...mesa, op: mesa.op.filter(({ k }) => k !== uma.k) }))
            }
          />
        ))}
      </div>
    </div>
  );
}
