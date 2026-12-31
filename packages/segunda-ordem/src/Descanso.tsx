/* O descanso entre as cenas. Regras adaptadas do VULCAN, documento de fãs: o playtest ainda não traz as dele. */
import { useState } from 'react';
import { pat, type Dd } from './base';
import { descansa, lnF, perK, type S } from './tipos';
import { rolaDs, rolaT } from './Rolar';
import { som } from './som';
import { nmP } from './base';
import { Esc, Mod, Ps, Ric, useApp } from './ui';
type Am = 'con' | 'rec' | 'pre' | 'lon' | 'vig';
const AMB: [Am, string, string][] = [
  ['con', 'Confortável', 'Cama, silêncio, porta trancada'],
  ['rec', 'Tem mantimentos', 'Comida, água, remédio e material'],
  ['pre', 'Precário ou curto', 'Uma ação a menos'],
  ['lon', 'Descanso longo', 'Dias de folga. Uma ação a mais'],
  ['vig', 'Alguém fica de guarda', 'Você vigia: uma ação a mais, mas recupera um passo a menos'],
];
const ACO: { k: string; n: string; x: string; pre?: Am; ps?: string[]; dt?: number }[] = [
  { k: 'dor', n: 'Dormir', x: 'Recupera *PV*: dois dados por patamar.' },
  {
    k: 'rel',
    n: 'Relaxar',
    x: 'Música, banho, conversa. Recupera *PD*: dois dados por patamar.',
    pre: 'con',
  },
  {
    k: 'com',
    n: 'Comer bem',
    x: 'Uma refeição de verdade. O dado de *Dormir* sobe um passo.',
    pre: 'rec',
  },
  {
    k: 'tre',
    n: 'Treinar',
    x: 'Teste a perícia (DT 10). Se passar, ela sobe *um passo* até o próximo descanso.',
    dt: 10,
  },
  {
    k: 'cui',
    n: 'Cuidar de alguém',
    x: 'Teste *Medicina* (DT 10). Se passar, o Dormir da outra pessoa sobe *um passo*.',
    pre: 'rec',
    ps: ['med'],
    dt: 10,
  },
  {
    k: 'aca',
    n: 'Acalmar alguém',
    x: 'Teste *Disciplina* (DT 10). Se passar, o Relaxar da outra pessoa sobe *um passo*.',
    pre: 'con',
    ps: ['disc'],
    dt: 10,
  },
  {
    k: 'con',
    n: 'Consertar ou fabricar',
    x: 'Teste a perícia do item (DT 10, ou 7 para conserto).',
    pre: 'rec',
    ps: ['maq', 'tec', 'crime', 'sobr', 'ofic', 'med'],
    dt: 10,
  },
  {
    k: 'rev',
    n: 'Rever o caso',
    x: 'Escolha uma cena e investigue de novo por *3 rodadas*. Se já acharam tudo, o mestre avisa.',
    pre: 'con',
  },
  {
    k: 'int',
    n: 'Cuidar da vida',
    x: 'Ligar para alguém, escrever, comprar um presente. Conte a cena para a mesa.',
  },
];
const DD = [4, 6, 8, 10, 12];
export function Descanso() {
  const { f, up, close, toast } = useApp(),
    s = f as S,
    [am, setAm] = useState<Am[]>(['con', 'rec']),
    [l, setL] = useState<string[]>(['dor', 'rel']),
    [aj, setAj] = useState<Record<string, number>>({ dor: 0, rel: 0 }),
    [pk, setPk] = useState<Record<string, string>>({ con: 'maq', tre: 'vig' }),
    [res, setRes] = useState<string[] | null>(null),
    n = Math.max(
      1,
      2 - Number(am.includes('pre')) + Number(am.includes('lon')) + Number(am.includes('vig')),
    ),
    P = pat(s.nv) + 1,
    dado = (k: string) =>
      DD[
        Math.max(
          0,
          Math.min(
            4,
            1 + aj[k] - Number(am.includes('vig')) + Number(k === 'dor' && l.includes('com')),
          ),
        )
      ],
    pode = (q: (typeof ACO)[0]) => !q.pre || am.includes(q.pre),
    vai = l.filter((k) => pode(ACO.find((q) => q.k === k)!)),
    kp = Object.keys(s.per);
  const go = () => {
    som('dado');
    const r: string[] = [];
    let pv = 0,
      pd = 0;
    for (const k of vai) {
      const q = ACO.find((z) => z.k === k)!;
      if (k === 'dor') {
        pv = rolaT(`${2 * P}d${dado('dor')}`);
        r.push(`Dormiu: +${pv} PV.`);
      } else if (k === 'rel') {
        pd = rolaT(`${2 * P}d${dado('rel')}`);
        r.push(`Relaxou: +${pd} PD.`);
      } else if (q.dt) {
        const a = perK(s, q.ps?.length === 1 ? q.ps[0] : pk[k]),
          x = rolaDs([a.d, s.at[a.a] as Dd], false, q.dt);
        r.push(`${q.n}: ${a.n} deu ${x.tot}. ${x.tot >= q.dt ? 'Passou.' : 'Não passou.'}`);
      } else r.push(`${q.n}: feito.`);
    }
    up('descanso', (x) => ({
      ...descansa(x),
      pv: Math.min(x.pvM, x.pv + pv),
      pd: Math.min(x.pdM, x.pd + pd),
    }));
    setRes(r);
  };
  if (res)
    return (
      <Mod
        t="Descanso"
        w={560}
        foot={
          <button
            className="b p gr"
            onClick={() => {
              close();
              toast('Descansou');
            }}
          >
            Pronto
          </button>
        }
      >
        <div className="grid gap-3">
          {res.map((q, i) => (
            <p key={i} className="cta">
              {q}
            </p>
          ))}
          <p>
            Agora:{' '}
            <b className="ca">
              PV {s.pv} de {s.pvM}, PD {s.pd} de {s.pdM}
            </b>
            .
          </p>
        </div>
      </Mod>
    );
  return (
    <Mod
      t="Descanso"
      w={760}
      foot={
        <button className="b p gr" disabled={!vai.length || vai.length > n} onClick={go}>
          {vai.length > n ? `Tire ${vai.length - n}` : 'Descansar'}
        </button>
      }
    >
      <div className="grid gap-5">
        <div>
          <p className="lab">Como é o lugar</p>
          <div className="opl folg">
            {AMB.map(([k, t, x]) => (
              <button
                key={k}
                type="button"
                className={am.includes(k) ? 'on' : ''}
                aria-pressed={am.includes(k)}
                onClick={() => setAm(am.includes(k) ? am.filter((z) => z !== k) : [...am, k])}
              >
                <b>{t}</b>
                <small>{x}</small>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className={`cta${vai.length === n ? ' ok' : vai.length > n ? ' ru' : ''}`}>
            Você tem{' '}
            <b>
              {n} {n > 1 ? 'ações' : 'ação'}
            </b>
            , e escolheu {vai.length}.
          </p>
          <div className="opl folg mt-2">
            {ACO.map((q) => {
              const ok = pode(q),
                on = ok && l.includes(q.k);
              return (
                <button
                  key={q.k}
                  type="button"
                  disabled={!ok}
                  className={on ? 'on' : ''}
                  aria-pressed={on}
                  onClick={() => setL(l.includes(q.k) ? l.filter((z) => z !== q.k) : [...l, q.k])}
                >
                  <b>{q.n}</b>
                  <small>
                    {ok ? '' : `Precisa de: ${AMB.find((z) => z[0] === q.pre)![1].toLowerCase()}`}
                  </small>
                  <span className="ric">
                    <Ric t={q.x} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        {(['dor', 'rel'] as const)
          .filter((k) => vai.includes(k))
          .map((k) => (
            <div key={k} className="lin ali">
              <p className="flex-1">
                {k === 'dor' ? 'Dormir' : 'Relaxar'} rola{' '}
                <b className="ca">
                  {2 * P}d{dado(k)}
                </b>{' '}
                de {k === 'dor' ? 'PV' : 'PD'}
              </p>
              <Ps
                l={k === 'dor' ? 'Passos a mais no dormir' : 'Passos a mais no relaxar'}
                v={aj[k]}
                b={3}
                on={(v) => setAj({ ...aj, [k]: v })}
              />
            </div>
          ))}
        {vai.includes('tre') && (
          <Esc
            l="Treinar qual"
            o={kp.map((k) => [k, nmP(k, lnF(s))] as const)}
            v={pk.tre}
            on={(tre) => setPk({ ...pk, tre })}
          />
        )}
        {vai.includes('con') && (
          <Esc
            l="Consertar com qual"
            o={ACO.find((q) => q.k === 'con')!.ps!.map((k) => [k, nmP(k, lnF(s))] as const)}
            v={pk.con}
            on={(con) => setPk({ ...pk, con })}
          />
        )}
        <p className="di">
          Também faz o fim da cena. As regras são homebrew, adaptadas do VULCAN, porque o playtest
          ainda não traz as dele. O passo do treino você sobe na aba Perícias, e desce depois.
        </p>
      </div>
    </Mod>
  );
}
