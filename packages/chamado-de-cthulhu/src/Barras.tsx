import type { ReactNode } from 'react';
import type { Recurso } from './tipos';
import { useState } from 'react';
import { useRolagem } from './Rolagem';
import { dado, rolaFormula } from './dados';
import { Campo, Janela, Numero, Simbolo, useFicha } from './ui';

const CONDICOES: Record<Recurso, [string, string][]> = {
  pv: [
    ['grave', 'Lesão grave'],
    ['inc', 'Inconsciente'],
    ['mor', 'Morrendo'],
  ],
  san: [
    ['temp', 'Temporária'],
    ['indef', 'Indefinida'],
  ],
  pm: [],
  sorte: [],
};

export function Barra({ k, t, max, ex }: { k: Recurso; t: string; max: number; ex: ReactNode }) {
  const { s, up } = useFicha();
  const atual = s[k];
  const soma = (quanto: number) =>
    up(t, (antes) => ({ ...antes, [k]: Math.max(0, Math.min(max, antes[k] + quanto)) }));
  const parte = max ? (atual / max) * 100 : 0;
  const passo = (quanto: number, sinal: string) => (
    <button
      aria-label={`${t}: ${quanto > 0 ? 'mais' : 'menos'} ${Math.abs(quanto)}`}
      title={`${quanto > 0 ? '+' : '−'}${Math.abs(quanto)}`}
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
          <i style={{ width: `${parte}%` }} />
          {k === 'san' && s.dia > 0 && max > 0 && (
            <em
              style={{
                left: `${Math.min(100, (Math.max(0, s.dia - Math.max(1, Math.floor(s.dia / 5))) / max) * 100)}%`,
              }}
              title="Chegar aqui hoje é insanidade indefinida"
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
        {CONDICOES[k].length > 0 && (
          <div className="cxf">
            {CONDICOES[k].map(([chave, nome]) => (
              <button
                key={chave}
                className={s.fl[chave] ? 'on' : ''}
                aria-pressed={!!s.fl[chave]}
                onClick={() =>
                  up(nome, (antes) => ({
                    ...antes,
                    fl: { ...antes.fl, [chave]: !antes.fl[chave] },
                  }))
                }
              >
                {nome}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function SofrerDano() {
  const { s, c, up, close, toast } = useFicha();
  const { teste } = useRolagem();
  const [dano, setDano] = useState(0);
  const [ignora, setIgnora] = useState(false);
  const perde = Math.max(0, dano - (ignora ? 0 : c.prot));
  const metade = Math.ceil(c.pvM / 2);
  const grave =
    perde > 0 &&
    (s.tal.includes('Queixo de ferro') && s.op.pulp ? perde > c.pvM / 2 : perde >= metade);
  const resta = Math.max(0, s.pv - perde);
  const morte = perde > c.pvM;
  const aplica = () => {
    up('dano', (antes) => {
      let falta = Math.min(dano, ignora ? 0 : c.prot);
      const itens = antes.itens.map((item) => {
        if (!antes.op.slots || !item.eq || !item.pr || falta <= 0) {
          return item;
        }
        const gasto = Math.min(falta, item.pr);
        falta -= gasto;
        return { ...item, dg: item.dg + gasto };
      });
      return {
        ...antes,
        itens: itens,
        pv: resta,
        fl: {
          ...antes.fl,
          grave: antes.fl.grave || grave,
          inc: antes.fl.inc || resta === 0,
          mor: antes.fl.mor || (resta === 0 && (grave || !!antes.fl.grave)),
        },
      };
    });
    close();
    if (morte) {
      toast('Dano acima da Vida máxima: morte na hora');
    } else if (grave && resta > 0) {
      teste({
        n: 'CON para não desmaiar',
        k: s.a.con,
        livre: true,
        fim: (nivel) =>
          nivel < 2 && up('desmaio', (antes) => ({ ...antes, fl: { ...antes.fl, inc: true } })),
      });
    }
  };
  return (
    <Janela
      t="Sofrer dano"
      w={440}
      foot={
        <button className="b p" disabled={!dano} onClick={aplica}>
          Aplicar
        </button>
      }
    >
      <Campo l="Quanto">
        <Numero v={dano} on={setDano} />
      </Campo>
      {c.prot > 0 && (
        <label className="flex items-center gap-2 mt-3">
          <input
            type="checkbox"
            checked={ignora}
            onChange={(evento) => setIgnora(evento.target.checked)}
          />
          Ignora a proteção ({c.prot})
        </label>
      )}
      <p className="mt-3" role="status">
        {dano ? (
          <>
            {'Perde '}
            <b>{perde}</b>
            {' e fica com '}
            <b>{resta}</b>
            {'. '}
            {morte
              ? 'É morte na hora.'
              : grave
                ? 'É lesão grave: você cai e testa CON para não desmaiar.'
                : ''}
          </>
        ) : (
          `De ${metade} para cima em um golpe só é lesão grave.`
        )}
      </p>
    </Janela>
  );
}

export function FimDaSessao() {
  const { s, c, up, close } = useFicha();
  const [linhas, setLinhas] = useState<string[] | null>(null);
  const marcadas = c.ps.filter((pessoa) => pessoa.m);
  const rola = () => {
    const linhas = [];
    let recuperada = 0;
    const sk = { ...s.sk };
    for (const pericia of marcadas) {
      const saiu = dado(100);
      const pontos = sk[pericia.k];
      if (saiu > pericia.t || saiu > 95) {
        const saiu2 = dado(10);
        sk[pericia.k] = { ...pontos, x: pontos.x + saiu2, m: undefined };
        linhas.push(`${pericia.k}: tirou ${saiu}, sobe ${saiu2} e vai a ${pericia.t + saiu2}`);
        if (pericia.t < 90 && pericia.t + saiu2 >= 90) {
          const ganho = dado(6) + dado(6);
          recuperada += ganho;
          linhas.push(`Chegou a 90: recupera ${ganho} de Sanidade`);
        }
      } else {
        sk[pericia.k] = { ...pontos, m: undefined };
        linhas.push(`${pericia.k}: tirou ${saiu}, fica em ${pericia.t}`);
      }
    }
    let sorte = 0;
    if (s.op.gs) {
      const saiu = dado(100);
      if (saiu > s.sorte) {
        sorte =
          dado(10) +
          (s.op.pulp ? dado(10) : 0) +
          (s.op.pulp && s.tal.includes('Sortudo') ? dado(10) : 0);
        linhas.push(`Sorte: tirou ${saiu}, recupera ${sorte}`);
      } else {
        linhas.push(`Sorte: tirou ${saiu}, não recupera`);
      }
    }
    up('evolução', (antes) => {
      const san = Math.min(c.sanM, antes.san + recuperada);
      return { ...antes, sk: sk, sorte: Math.min(99, antes.sorte + sorte), san: san, dia: san };
    });
    setLinhas(linhas);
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
          <button className="b p" onClick={rola}>
            Rolar tudo
          </button>
        )
      }
    >
      {linhas ? (
        <div className="grid gap-1.5">
          {linhas.length ? (
            linhas.map((linha) => (
              <p key={linha} className="cd">
                {linha}.
              </p>
            ))
          ) : (
            <p>Nada para rolar.</p>
          )}
        </div>
      ) : (
        <>
          <p>
            {'Rola as '}
            {marcadas.length} {marcadas.length === 1 ? 'perícia marcada' : 'perícias marcadas'}
            {s.op.gs ? ' e a recuperação de Sorte' : ''}.
          </p>
          {marcadas.length > 0 && (
            <p className="dim mt-2">{marcadas.map((pericia) => pericia.k).join(', ')}</p>
          )}
        </>
      )}
    </Janela>
  );
}

export function Descansar() {
  const { s, c, up, close, toast } = useFicha();
  const { teste } = useRolagem();
  const cuida = (nome: string, formula: string) =>
    teste({
      n: nome,
      k: c.P[nome]?.t ?? 0,
      per: nome,
      fim: (nivel) => {
        if (nivel < 2) {
          return;
        }
        const ganho = rolaFormula(formula).t;
        up('cura', (antes) => ({
          ...antes,
          pv: Math.min(c.pvM, antes.pv + ganho),
          fl: { ...antes.fl, mor: false, inc: antes.pv + ganho > 0 ? false : antes.fl.inc },
        }));
        toast(`Recuperou ${ganho} de Vida`);
      },
    });
  const dorme = () => {
    up('descanso', (antes) => ({
      ...antes,
      pm: c.pmM,
      dia: antes.san,
      pv: antes.fl.grave
        ? antes.pv
        : Math.min(
            c.pvM,
            antes.pv +
              (antes.op.pulp ? 2 : 1) * (antes.op.pulp && antes.tal.includes('Fôlego') ? 2 : 1),
          ),
      col: null,
      trm: antes.trm.map((trauma) => (trauma.on ? { ...trauma, on: undefined } : trauma)),
      fl: { ...antes.fl, inc: false, temp: false },
    }));
    close();
  };
  return (
    <Janela
      t="Descansar"
      w={440}
      foot={
        <button className="b p" onClick={dorme}>
          Passar a noite
        </button>
      }
    >
      <p>
        Recupera a Magia toda
        {s.fl.grave
          ? '. Com lesão grave a Vida não volta sozinha: precisa de cuidados e de teste de CON por semana'
          : ' e um pouco de Vida'}
        . A insanidade temporária passa, e o dia começa de novo para a conta da Sanidade.
      </p>
      <div className="cd mt-4">
        <p className="lab">Cuidar do ferimento agora</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            className="b s"
            disabled={s.pv >= c.pvM}
            onClick={() => cuida('Primeiros Socorros', '1')}
          >
            Primeiros Socorros: 1
          </button>
          <button className="b s" disabled={s.pv >= c.pvM} onClick={() => cuida('Medicina', '1d3')}>
            Medicina: 1d3
          </button>
        </div>
      </div>
    </Janela>
  );
}
