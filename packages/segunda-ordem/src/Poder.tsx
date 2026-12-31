/* Escolher o poder de um nível, e a tabela com todos eles. */
import { useState } from 'react';
import { PATN } from './base';
import { ESPC, PODER, espDe } from './dados-poder';
import { TABS, marcos } from './dados-nivel';
import type { Hb } from './base';
import { etiq, poeH, type S } from './tipos';
import { CriaHab, Escolhe, Usa } from './Habs';
import { PERFIL } from './dados-casa';
import { PFS, REC, corH, corPf, icDe, pfDe, recDe, soPf, type Pf } from './classe';
import { PlacaH, Placa, Sy } from './Simb';
import { Mod, Ric, Seg, cvar, useApp } from './ui';
/** Quais habilidades um nível dá. Devolve o tipo da escolha. */
export const tipoN = (s: S, n: number): '' | 'geral' | 'espec' | 'sec' =>
  !marcos(s, n).some((m) => m.k === 'hab') || n === 1
    ? ''
    : s.modo === 'higan'
      ? 'sec'
      : [4, 7, 10].includes(n)
        ? 'espec'
        : 'geral';
/** Níveis que ainda esperam uma habilidade. */
export const faltaH = (s: S) =>
  Array.from({ length: Math.min(10, s.nv) }, (_, i) => i + 1).filter(
    (n) => tipoN(s, n) && !s.pg.includes(n),
  );
const QUE: Record<string, [string, string]> = {
  geral: [
    'um poder geral',
    'Os do seu perfil vêm primeiro, com a cor dele. Os que só servem para outro perfil ficam escondidos.',
  ],
  espec: [
    'uma habilidade de especialização',
    'Escolha um caminho agora. Nos níveis 7 e 10 ele continua, com habilidades mais fortes.',
  ],
  sec: [
    'uma habilidade secundária',
    'Ela completa a do seu perfil. As de outros perfis ficam escondidas.',
  ],
};
export function Lista({ s, n, v, on }: { s: S; n: number; v: string; on: (h: Hb | null) => void }) {
  const t = tipoN(s, n),
    ja = espDe(s),
    i = [4, 7, 10].indexOf(n),
    [ou, setOu] = useState(false),
    [pf, setPf] = useState<Pf>(PFS.some((q) => q[0] === s.perf) ? (s.perf as Pf) : 'Executor'),
    tem = (h: Hb) => s.hab.some((z) => z.n === h.n),
    Bt = ({ h }: { h: Hb }) => {
      const c = corH(h);
      return (
        <button
          type="button"
          style={cvar(c)}
          className={v === h.n ? 'on' : ''}
          aria-pressed={v === h.n}
          disabled={tem(h)}
          onClick={() => on(v === h.n ? null : h)}
        >
          <span className="pbt">
            <PlacaH n={h.n} k={icDe(h)} c={c} s={38} />
            <span>
              <b>{h.n}</b>
              <small>{tem(h) ? 'Já está na ficha' : etiq(poeH(h))}</small>
            </span>
          </span>
          <Usa h={h} />
          <span className="ric">
            <Ric t={h.x} />
            {h.ap && <Ric t={`*Aprimorada.* ${h.ap}`} />}
          </span>
        </button>
      );
    },
    Q = QUE[t || 'geral'];
  return (
    <div className="grid gap-3">
      <div className="cta">
        <p>
          O nível {n} dá <b>{Q[0]}</b>. {Q[1]}
        </p>
        <p className="di mt-2">
          Toque em uma e depois em Pôr na ficha. {t === 'sec' ? 'O guia do Higan' : 'O livro'} ainda
          não traz a lista, então estas são homebrew. Se preferir, veja todas ou crie a sua.
        </p>
      </div>
      {t === 'espec' ? (
        <>
          {(ja && !ou
            ? [ja]
            : [...ESPC].sort(
                (a, b) => Number(pfDe(b.l[0]) === s.perf) - Number(pfDe(a.l[0]) === s.perf),
              )
          ).map((e) => (
            <section key={e.n} className="grid gap-2" style={cvar(corPf(pfDe(e.l[0])))}>
              <h3 className="vch">
                {e.n}
                <small>
                  {e.x}. Combina com {pfDe(e.l[0])}
                </small>
              </h3>
              <div className="opl folg">
                {(ja?.n === e.n ? e.l.slice(0, i + 1) : e.l.slice(0, 1)).map((h) => (
                  <Bt key={h.n} h={h} />
                ))}
              </div>
            </section>
          ))}
          {ja && (
            <button type="button" className="lk jsf" onClick={() => setOu(!ou)}>
              {ou ? `Só ${ja.n}` : 'Ver outras especializações'}
            </button>
          )}
        </>
      ) : (
        <>
          {ou || !PFS.some((q) => q[0] === s.perf) ? (
            <div className="pfs t3">
              {PFS.slice(0, 3).map(([k, c, ic, x]) => (
                <button
                  key={k}
                  type="button"
                  className={pf === k ? 'on' : ''}
                  aria-pressed={pf === k}
                  style={cvar(c)}
                  onClick={() => setPf(k)}
                >
                  <Placa k={ic} c={c} s={36} />
                  <span>
                    <b>{k}</b>
                    <small>{s.perf === k ? 'O seu perfil' : x}</small>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <button type="button" className="lk jsf" onClick={() => setOu(true)}>
              Ver as de outros perfis
            </button>
          )}
          {(
            [
              [
                `Usam ${REC[pf][0]}`,
                REC[pf][1],
                PERFIL.filter((h) => h.p === pf && recDe(h) === pf),
                1,
              ],
              [
                `Outras de ${pf}`,
                PFS.find((q) => q[0] === pf)![2],
                PERFIL.filter((h) => h.p === pf && recDe(h) !== pf),
                1,
              ],
              [
                'Gerais: qualquer perfil',
                'dado',
                PODER.filter((h) => !soPf(h) || soPf(h) === pf),
                0,
              ],
            ] as [string, string, Hb[], number][]
          ).map(
            ([n, ic, l, c]) =>
              l.length > 0 && (
                <section
                  key={n}
                  className={`grid gap-2${c ? ' spf' : ''}`}
                  style={c ? cvar(corPf(pf)) : undefined}
                >
                  <h3 className="fzh">
                    <Sy k={ic} s={24} />
                    {n}
                    <small>{l.length}</small>
                  </h3>
                  <div className="opl folg">
                    {l.map((h) => (
                      <Bt key={h.k + h.n} h={h} />
                    ))}
                  </div>
                </section>
              ),
          )}
        </>
      )}
    </div>
  );
}
export function PegaPoder({ n }: { n: number }) {
  const { f, upS, open, close, toast } = useApp(),
    s = f as S,
    [h, setH] = useState<Hb | null>(null);
  return (
    <Mod
      t={`Habilidade do nível ${n}`}
      w={860}
      foot={
        <>
          <button className="b" onClick={() => open(<Escolhe nv={n} />)}>
            Ver todas
          </button>
          <button className="b" onClick={() => open(<CriaHab nv={n} />)}>
            Criar a minha
          </button>
          <button
            className="b p gr"
            disabled={!h}
            onClick={() => {
              upS('habilidade', (z) => ({
                ...z,
                hab: [...z.hab, poeH(h!)],
                pg: [...new Set([...z.pg, n])],
              }));
              toast(`${h!.n} na ficha`);
              close();
            }}
          >
            Pôr na ficha
          </button>
        </>
      }
    >
      <Lista s={s} n={n} v={h?.n ?? ''} on={setH} />
    </Mod>
  );
}
/** As habilidades que os níveis dão e ainda não foram escolhidas. */
export function Pendentes() {
  const { f, open } = useApp(),
    s = f as S,
    l = faltaH(s);
  if (!l.length) return null;
  return (
    <section className="cx">
      <p>
        {l.length > 1
          ? `Faltam ${l.length} habilidades dos seus níveis.`
          : 'Falta 1 habilidade dos seus níveis.'}
      </p>
      <div className="lin">
        {l.map((n) => (
          <button key={n} type="button" className="b s p" onClick={() => open(<PegaPoder n={n} />)}>
            Nível {n}: escolher
          </button>
        ))}
      </div>
    </section>
  );
}
/** A progressão inteira, numa tabela só. */
export function Tabela({ s, m0 }: { s?: S; m0?: 'k' | 'h' }) {
  const [m, setM] = useState<'k' | 'h'>(m0 ?? (s?.modo === 'higan' ? 'h' : 'k')),
    T = m === 'k' ? TABS.LIVRO : TABS.HIGAN,
    pa = (n: number) => PATN[n >= 9 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0],
    pp = (n: number) =>
      m === 'h' ? (n >= 8 ? 12 : n >= 5 ? 10 : 8) : n >= 9 ? 12 : n >= 6 ? 10 : n >= 3 ? 8 : 6;
  return (
    <div className="grid gap-4">
      <Seg
        o={
          [
            ['k', 'Krampus'],
            ['h', 'Higan'],
          ] as const
        }
        v={m}
        on={setM}
      />
      <div className="mdt">
        <table className="tnv">
          <thead>
            <tr>
              <th>Nível</th>
              <th>O que ganha</th>
              {m === 'k' && <th>Patamar</th>}
              <th>Perícia até</th>
              {m === 'k' && <th>Atributo até</th>}
              {m === 'k' ? (
                <>
                  <th>
                    Física<small>PV / PD</small>
                  </th>
                  <th>
                    Emocional<small>PV / PD</small>
                  </th>
                  <th>
                    Equilibrada<small>PV / PD</small>
                  </th>
                </>
              ) : (
                <th>PV e PD, para dividir</th>
              )}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <tr key={n} className={s?.nv === n ? 'on' : ''}>
                <th>{n}</th>
                <td>
                  {(T[n] ?? []).map((q) => (
                    <p key={q.t}>{q.t}</p>
                  ))}
                </td>
                {m === 'k' && <td>{pa(n)}</td>}
                <td>d{pp(n)}</td>
                {m === 'k' && <td>d{n >= 6 ? 12 : 10}</td>}
                {m === 'k' ? (
                  <>
                    <td>
                      {n * 4} / {n * 2}
                    </td>
                    <td>
                      {n * 2} / {n * 4}
                    </td>
                    <td>
                      {n * 3} / {n * 3}
                    </td>
                  </>
                ) : (
                  <td>{n < 2 ? 'Começa no 2' : n === 2 ? 'Físico + Emoção + 12' : '+6'}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-2">
        {m === 'k' ? (
          <>
            <p className="di">
              No PV, some o dado de Físico. No PD, some o dado de Emoção. Sobe um nível no fim de
              cada missão.
            </p>
            <p className="di">
              Quem tem Mente alta ganha mais passos de perícia nos níveis 3, 6 e 9: 7 com d8, 8 com
              d10 e 9 com d12.
            </p>
          </>
        ) : (
          <p className="di">Os passos de perícia do começo são o dado de Mente mais 4.</p>
        )}
      </div>
    </div>
  );
}
export const VerTab = ({ s }: { s?: S }) => (
  <Mod t="Progressão por nível" w={980}>
    <Tabela s={s} />
  </Mod>
);
