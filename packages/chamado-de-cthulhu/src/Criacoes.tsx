import type { Criado } from './tipos';
import { confirma } from './Confirmacao';
import { CriadorDeEpoca } from './TelaDeEpocas';
import { CriadorDeOcupacao } from './TelaDeOcupacoes';
import { CriadorDePericia } from './TelaDePericias';
import { BotaoIcone, useFicha } from './ui';

export function Criacoes() {
  const { hb, setHb, open, c } = useFicha();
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
  const Linha = ({ n, x, ed, ap }: { n: string; x: string; ed?: () => void; ap: () => void }) => (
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
  return (
    <div className="grid gap-5">
      <p className="dim2">
        O que você cria aqui vale para todas as suas fichas neste aparelho e vai junto no JSON de
        quem usa.
      </p>
      <div>
        <div className="flex items-center gap-2">
          <h3 className="fd text-[1.2rem] flex-1">Ocupações</h3>
          <button className="b s p" onClick={() => open(<CriadorDeOcupacao />)}>
            Criar ocupação
          </button>
        </div>
        {hb.oc.map((ocupacao) => (
          <Linha
            key={ocupacao.n}
            n={ocupacao.n}
            x={`${ocupacao.sk.length} fixas, ${ocupacao.so + ocupacao.li} à escolha, crédito ${ocupacao.cr[0]} a ${ocupacao.cr[1]}`}
            ed={() => open(<CriadorDeOcupacao v={ocupacao} />)}
            ap={() =>
              apaga(ocupacao.n, (mesa) => ({
                ...mesa,
                oc: mesa.oc.filter((ocupacao2) => ocupacao2.n !== ocupacao.n),
              }))
            }
          />
        ))}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h3 className="fd text-[1.2rem] flex-1">Perícias</h3>
          <button className="b s p" onClick={() => open(<CriadorDePericia />)}>
            Criar perícia
          </button>
        </div>
        {(hb.per ?? []).map((criada) => (
          <Linha
            key={criada[0]}
            n={`${criada[0]}, ${criada[1]}`}
            x={criada[2] || 'Sem descrição'}
            ed={() => open(<CriadorDePericia p={criada} />)}
            ap={() =>
              apaga(criada[0], (h) => ({
                ...h,
                per: (h.per ?? []).filter((criada2) => criada2[0] !== criada[0]),
              }))
            }
          />
        ))}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h3 className="fd text-[1.2rem] flex-1">Ambientações</h3>
          <button className="b s p" onClick={() => open(<CriadorDeEpoca />)}>
            Criar ambientação
          </button>
        </div>
        {hb.amb.map((epoca) => (
          <Linha
            key={epoca.k}
            n={epoca.n}
            x={`${epoca.ano}${epoca.k === c.amb.k ? ', em uso nesta ficha' : ''}`}
            ap={() =>
              apaga(epoca.n, (h) => ({ ...h, amb: h.amb.filter((epoca2) => epoca2.k !== epoca.k) }))
            }
          />
        ))}
      </div>
    </div>
  );
}
