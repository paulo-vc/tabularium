import { useState, type ReactNode } from 'react';
import { DESASTRE, EXTREMO, SUCESSO, dado, rolaLetalidade } from './dados';
import { saiDoColapso } from './mente';
import { ANTINATURAL } from './pericias';
import { useRolagem } from './Rolagem';
import type { Recurso } from './tipos';
import { Campo, Janela, Numero, Simbolo, useFicha } from './ui';

export function FimDaSessao() {
  const { c, up, close } = useFicha();
  const marcadas = c.ps.filter(({ m, k }) => m && k !== ANTINATURAL);
  const [linhas, setLinhas] = useState<string[] | null>(null);
  const sobe = (porDado: boolean) => {
    const ganhos = marcadas.map(({ k, t }) => ({ k, t, ganho: porDado ? dado(4) : 1 }));
    up('evolução', (antes) => ({
      ...antes,
      sk: {
        ...antes.sk,
        ...Object.fromEntries(
          ganhos.map(({ k, ganho }) => {
            const { b, x } = antes.sk[k];
            return [k, { b, x: x + ganho }];
          }),
        ),
      },
    }));
    setLinhas(ganhos.map(({ k, t, ganho }) => `${k}: de ${t} para ${Math.min(99, t + ganho)}`));
  };
  return (
    <Janela
      t="Fim da sessão"
      w={520}
      foot={
        linhas ? (
          <button className="b p" onClick={close}>
            Pronto
          </button>
        ) : (
          <>
            <button className="b" disabled={!marcadas.length} onClick={() => sobe(true)}>
              Subir 1d4 cada
            </button>
            <button className="b p" disabled={!marcadas.length} onClick={() => sobe(false)}>
              Subir 1 cada
            </button>
          </>
        )
      }
    >
      {linhas ? (
        <div className="grid gap-1.5">
          {linhas.map((linha) => (
            <p key={linha} className="cd">
              {linha}
            </p>
          ))}
        </div>
      ) : marcadas.length ? (
        <>
          <p>
            {'Falhou e marcou: '}
            <b>{marcadas.map(({ k }) => k).join(', ')}</b>.
          </p>
          <p className="dim mt-2">A regra é subir 1. O 1d4 é para mesa que evolui mais rápido.</p>
        </>
      ) : (
        <p>Nenhuma perícia marcada. Só marca quando falha.</p>
      )}
    </Janela>
  );
}

export function Barra({
  k,
  t,
  max,
  ex,
  no,
}: {
  k: Recurso;
  t: string;
  max: number;
  ex: ReactNode;
  /** O que aparece embaixo da barra. */
  no?: ReactNode;
}) {
  const { s, up } = useFicha();
  const atual = s[k];
  const soma = (quanto: number) =>
    up(t, (antes) => ({ ...antes, [k]: Math.max(0, Math.min(max, antes[k] + quanto)) }));
  const passo = (quanto: number, sinal: string) => (
    <button
      aria-label={`${t}: ${quanto > 0 ? 'mais' : 'menos'} ${Math.abs(quanto)}`}
      onClick={() => soma(quanto)}
    >
      {sinal}
    </button>
  );
  return (
    <div className={`cx ${k}`}>
      <span className="cxi">
        <Simbolo k={k} s={72} />
      </span>
      <div className="cxc">
        <div className="cxt">
          <span>{t}</span>
          {ex}
        </div>
        <div
          className="bar2"
          role="meter"
          aria-label={t}
          aria-valuenow={atual}
          aria-valuemin={0}
          aria-valuemax={max}
        >
          <i style={{ width: `${max ? (atual / max) * 100 : 0}%` }} />
          {k === 'san' && (
            <em
              style={{ left: `${(s.rup / Math.max(1, max)) * 100}%` }}
              title={`Ruptura em ${s.rup}`}
            />
          )}
          {passo(-5, '«')}
          {passo(-1, '‹')}
          <span>
            <Numero
              v={atual}
              max={max}
              aria-label={`${t} atual`}
              on={(valor) => up(t, (antes) => ({ ...antes, [k]: valor }))}
            />
            /<b>{max}</b>
          </span>
          {passo(1, '›')}
          {passo(5, '»')}
        </div>
        {no}
      </div>
    </div>
  );
}

export const Aviso = ({ children }: { children: ReactNode }) => (
  <p className="av text-[.92rem]" role="status">
    {children}
  </p>
);

export function SofrerDano() {
  const { s, c, up, close, toast } = useFicha();
  const [dano, setDano] = useState(0);
  const [perfura, setPerfura] = useState(0);
  const [letal, setLetal] = useState(0);
  const segura = Math.max(0, c.prot - perfura);
  const perde = Math.max(0, dano - segura);
  const como = (vida: number) => (vida === 0 ? ' Morreu.' : vida <= 2 ? ' Desmaia.' : '');
  const aplica = (quanto: number, recado: string) => {
    const pv = Math.max(0, s.pv - quanto);
    up('dano', (antes) => ({ ...antes, pv }));
    close();
    toast(`${recado}${como(pv)}`);
  };
  const rolaMorte = () => {
    const { r, morre, dano: saiu } = rolaLetalidade(letal);
    const quanto = morre ? s.pv : Math.max(0, saiu - segura);
    aplica(
      quanto,
      morre ? `Letalidade: tirou ${r}.` : `Tirou ${r}: ${saiu} de dano, perdeu ${quanto}.`,
    );
  };
  return (
    <Janela
      t="Sofrer dano"
      w={460}
      foot={
        <button
          className="b p"
          disabled={!dano}
          onClick={() => aplica(perde, `Perdeu ${perde} de Vida.`)}
        >
          Aplicar
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        <Campo l="Dano">
          <Numero v={dano} on={setDano} />
        </Campo>
        {c.prot > 0 && (
          <Campo l="Perfuração da arma">
            <Numero v={perfura} on={setPerfura} />
          </Campo>
        )}
      </div>
      <p className="mt-3" role="status">
        {dano ? (
          <>
            {segura > 0 && `A proteção segura ${segura}. `}
            {'Perde '}
            <b>{perde}</b>
            {' e fica com '}
            <b>{Math.max(0, s.pv - perde)}</b>.{como(Math.max(0, s.pv - perde))}
          </>
        ) : c.prot ? (
          `Sua proteção é ${c.prot}.`
        ) : (
          'Você está sem proteção.'
        )}
      </p>
      <div className="cd mt-4 flex items-end gap-2">
        <Campo l="Ou letalidade da arma" className="flex-1">
          <Numero v={letal} max={99} on={setLetal} />
        </Campo>
        <button className="b" disabled={!letal} onClick={rolaMorte}>
          Rolar e aplicar
        </button>
      </div>
    </Janela>
  );
}

export function Descansar() {
  const { s, c, up, close, toast } = useFicha();
  const { teste } = useRolagem();
  const insone = s.trm.some(({ n, st }) => n === 'Insônia' && st === 'a');
  const dorme = () => {
    const von = Math.max(s.von, Math.min(c.vonM, s.von + (insone ? 0 : dado(6))));
    up('descanso', (antes) => ({ ...saiDoColapso(antes), von }));
    toast(insone ? 'Insônia: a noite não devolveu nada' : `Recuperou ${von - s.von} de Vontade`);
    close();
  };
  const cuida = (pericia: string) =>
    teste({
      n: pericia,
      k: c.P[pericia].t,
      per: pericia,
      fim: (nivel) => {
        if (nivel < SUCESSO && nivel !== DESASTRE) return;
        const ganho = nivel === DESASTRE ? -1 : dado(4) * (nivel === EXTREMO ? 2 : 1);
        up('cura', (antes) => ({
          ...antes,
          pv: Math.max(0, Math.min(Math.max(antes.pv, c.pvM), antes.pv + ganho)),
        }));
        toast(ganho > 0 ? `Recuperou ${ganho} de Vida` : 'Piorou: perdeu 1 de Vida');
      },
    });
  return (
    <Janela
      t="Descansar"
      w={460}
      foot={
        <button className="b p" onClick={dorme}>
          Dormir
        </button>
      }
    >
      <p>
        Uma noite inteira devolve 1d6 de Vontade e encerra o colapso.
        {insone ? ' Com insônia ativa, não devolve Vontade.' : ''}
      </p>
      <div className="cd mt-4">
        <p className="lab">Cuidar do ferimento agora (1d4)</p>
        <div className="flex flex-wrap gap-1.5">
          {['Primeiros Socorros', 'Medicina'].map((pericia) => (
            <button
              key={pericia}
              className="b s"
              disabled={s.pv >= c.pvM}
              onClick={() => cuida(pericia)}
            >
              {pericia} {c.P[pericia].t}
            </button>
          ))}
        </div>
        <p className="dim text-[.88rem] mt-1.5">Uma vez por ferimento.</p>
      </div>
    </Janela>
  );
}

export function PontoDeRuptura() {
  const { s, up } = useFicha();
  return (
    <Numero
      v={s.rup}
      max={99}
      aria-label="Ponto de ruptura"
      on={(valor) => up('ruptura', (antes) => ({ ...antes, rup: valor }))}
    />
  );
}
