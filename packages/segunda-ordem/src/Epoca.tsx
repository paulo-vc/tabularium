/* Época e tipo: os que vêm prontos e os que a pessoa cria. */
import { loja } from './loja';
import { useState } from 'react';
import { CENAS } from './cenas';
import { PRONTOS, conjs, pacotes, vesteCj } from './conj';
import { EConj } from './Editor';
import type { F } from './tipos';
import { IB, Tx, useApp } from './ui';
const BASE: [string, string, string, string][] = [
  ['m', 'Moderno', 'Hoje. Celular, carro e arma de fogo', 'rua'],
  ['v', 'Medieval', 'Espada, reza e bicho no mato', 'pedras'],
  ['4', 'Todas', 'As perícias de todas as épocas, juntas', 'quadro'],
];
/** Folha que combina com a época, para quem quer mudar o visual junto. */
const FOLHA: Record<string, number> = { v: 3, Higan: 6 };
/** Quais perícias existem: um pacote pronto ou um seu. */
export function Epoca() {
  const { f: f0, up, toast } = useApp(),
    f = f0!,
    c = f.t === 'c',
    l = pacotes(),
    meus = l.filter((q) => !PRONTOS.some((z) => z.n === q.n && !conjs().some((w) => w.n === q.n))),
    at =
      f.cj && l.some((q) => q.n === f.cj)
        ? f.cj
        : f.cj
          ? '?'
          : !f.era && f.modo === 'higan'
            ? 'Higan'
            : f.era === 4
              ? '4'
              : (c ? f.modo === 'vigilia' : f.era === 3 || (!f.era && f.modo === 'vigilia'))
                ? 'v'
                : 'm',
    poe = (k: string) =>
      up('época', (x) => {
        const q = l.find((z) => z.n === k);
        if (q)
          return !c && k === 'Higan' && x.modo === 'higan'
            ? ({ ...x, cj: '', oc: [], era: 0 } as F)
            : vesteCj(x, q);
        return {
          ...x,
          cj: '',
          oc: [],
          ...(c
            ? {
                era: k === '4' ? 4 : 0,
                ...(k === '4' ? {} : { modo: k === 'v' ? 'vigilia' : 'playtest' }),
              }
            : { era: k === '4' ? 4 : k === 'v' ? 3 : 1 }),
        } as F;
      }),
    cd: [string, string, string, string][] = [
      ...BASE.slice(0, 2),
      ...PRONTOS.filter((q) => l.includes(q)).map((q): [string, string, string, string] => [
        q.n,
        q.n,
        q.x,
        q.cen,
      ]),
      ...meus.map((q): [string, string, string, string] => [
        q.n,
        q.n,
        `Seu. ${q.per.length + q.px.length} perícias`,
        'arquivo',
      ]),
      BASE[2],
    ],
    S = cd.find((q) => q[0] === at);
  return (
    <div className="grid gap-3">
      <div>
        <p className="lab">Época: quais perícias existem</p>
        <div className="epc">
          {cd.map(([k, n, x, u]) => (
            <button
              key={k}
              type="button"
              className={at === k ? 'on' : ''}
              aria-pressed={at === k}
              onClick={() => poe(k)}
              style={{
                backgroundImage: `linear-gradient(180deg,#0000 20%,#000d 78%),url(${CENAS[u][2]})`,
              }}
            >
              <b>{n}</b>
              <small>{x}</small>
            </button>
          ))}
        </div>
        {S && S[0] !== '4' && !c && (
          <button
            type="button"
            className="b s mt-2"
            onClick={() => {
              up(
                'visual da época',
                (x) =>
                  ({
                    ...x,
                    vis: {
                      ...x.vis,
                      ...(FOLHA[S[0]] ? { l: FOLHA[S[0]] as 6 } : {}),
                      cen: S[3],
                      fi: '',
                      bg: '',
                      fun: '',
                    },
                  }) as F,
              );
              toast('Folha e cenário trocados');
            }}
          >
            Usar também o visual de {S[1]}
          </button>
        )}
      </div>
      <EConj />
    </div>
  );
}
const K = 'op2:tipos',
  TIPOS = ['Criatura', 'Humano', 'Animal', 'Entidade', 'Objeto', 'Chefe'],
  le = (): string[] => {
    try {
      const l = JSON.parse(loja.getItem(K) ?? '[]');
      return Array.isArray(l)
        ? l
            .filter((q) => typeof q === 'string' && q.trim())
            .map((q) => q.slice(0, 40))
            .slice(0, 40)
        : [];
    } catch {
      return [];
    }
  };
/** Tipo da criatura, com os que a pessoa inventou guardados. */
export function Tipos({ v, on }: { v: string; on: (t: string) => void }) {
  const [l, setL] = useState(le),
    [n, setN] = useState<string | null>(null),
    g = (x: string[]) => {
      setL(x);
      try {
        loja.setItem(K, JSON.stringify(x));
      } catch {
        /**/
      }
    },
    cria = () => {
      const t = (n ?? '').trim();
      if (!t) return;
      if (![...TIPOS, ...l].includes(t)) g([...l, t]);
      on(t);
      setN(null);
    },
    meu = l.includes(v),
    so = v && !TIPOS.includes(v) && !meu;
  return (
    <div>
      <p className="lab">Tipo</p>
      <div className="lin">
        {[...TIPOS, ...l, ...(so ? [v] : [])].map((t) => (
          <button
            key={t}
            type="button"
            className={`b s${v === t ? ' sel' : ''}`}
            aria-pressed={v === t}
            onClick={() => on(t)}
          >
            {t}
          </button>
        ))}
        <button
          type="button"
          className="b s"
          aria-expanded={n !== null}
          onClick={() => setN(n === null ? '' : null)}
        >
          Criar tipo
        </button>
        {meu && (
          <button
            type="button"
            className="lk"
            onClick={() => {
              g(l.filter((q) => q !== v));
              on('Criatura');
            }}
          >
            Apagar {v}
          </button>
        )}
      </div>
      {n !== null && (
        <div className="lin nw mt-2">
          <Tx
            aria-label="Nome do tipo"
            v={n}
            on={setN}
            placeholder="Abissal, Construto, Eco"
            maxLength={40}
          />
          <button type="button" className="b p" disabled={!n.trim()} onClick={cria}>
            Guardar
          </button>
          <IB n="x" s={17} t="Cancelar" on={() => setN(null)} />
        </div>
      )}
    </div>
  );
}
