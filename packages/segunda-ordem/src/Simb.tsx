/* Escolher um símbolo, e colar símbolos na folha. */
import { useState } from 'react';
import { SIMB, simb, type Sim } from './simbolos';
import { ICN } from './icones';
import { caraO, caraV } from './dados-meuvo';
import { uid, type F } from './tipos';
import { Busca, Esc, IB, Ln, Mod, Tg, cvar, hit, useApp } from './ui';
export const Sy = ({ k, s = 24 }: { k: string; s?: number }) => (
  <svg
    viewBox="0 0 24 24"
    width={s}
    height={s}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.700"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ flex: 'none' }}
  >
    <path d={simb(k)?.d ?? ''} />
  </svg>
);
export const Placa = ({ k, c, s = 44 }: { k: string; c: string; s?: number }) => (
  <span className="plq" style={{ ...cvar(c), width: s, height: s }}>
    <Sy k={k} s={Math.round(s * 0.62)} />
  </span>
);
/** A placa de uma habilidade: o desenho dela, ou o símbolo do que ela faz. */
export const Ih = ({ n, s = 24 }: { n: string; s?: number }) =>
  ICN[n.trim()] ? (
    <svg
      viewBox="0 0 512 512"
      width={s}
      height={s}
      fill="currentColor"
      aria-hidden="true"
      className="ich"
      style={{ flex: 'none' }}
    >
      <path d={ICN[n.trim()]} />
    </svg>
  ) : null;
export const PlacaH = ({ n, k, c, s = 44 }: { n: string; k: string; c: string; s?: number }) =>
  ICN[n.trim()] ? (
    <span className="plq" style={{ ...cvar(c), width: s, height: s }}>
      <Ih n={n} s={Math.round(s * 0.72)} />
    </span>
  ) : (
    <Placa k={k} c={c} s={s} />
  );
export const CORES = [
  '#c8402a',
  '#d8702a',
  '#d8a24a',
  '#8aa53c',
  '#4a9a6a',
  '#3aa6a0',
  '#3f7fd0',
  '#7a5bd0',
  '#b8509a',
  '#e8e2d6',
  '#8b909c',
  '#1a1a1a',
];
export const Cor = ({ v, on, l = 'Cor' }: { v: string; on: (c: string) => void; l?: string }) => (
  <div>
    <p className="lab">{l}</p>
    <div className="lin crz">
      {CORES.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`Cor ${c}`}
          aria-pressed={v === c}
          className={v === c ? 'on' : ''}
          style={{ background: c }}
          onClick={() => on(c)}
        />
      ))}
      <label className="crl">
        <input type="color" aria-label="Outra cor" value={v} onChange={(e) => on(e.target.value)} />
        Outra
      </label>
    </div>
  </div>
);
export function PegaSim({
  v,
  on,
  c = '#d8a24a',
}: {
  v: string;
  on: (k: string) => void;
  c?: string;
}) {
  const [q, setQ] = useState(''),
    l = SIMB.map(([t, z]) => [t, z.filter((s) => !q || hit(q, s.n, t))] as const).filter(
      (z) => z[1].length,
    );
  return (
    <div className="grid gap-3 psm" style={cvar(c)}>
      <Busca v={q} on={setQ} p="Achar símbolo: lua, chave, corvo" />
      {!l.length && <p className="vaz">Nenhum com esse nome.</p>}
      {l.map(([t, z]) => (
        <section key={t}>
          <p className="lab">{t}</p>
          <div>
            {z.map((s) => (
              <button
                key={s.k}
                type="button"
                title={s.n}
                aria-label={s.n}
                aria-pressed={v === s.k}
                className={v === s.k ? 'on' : ''}
                onClick={() => on(s.k)}
              >
                <Sy k={s.k} s={28} />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
/** Símbolo e cor de uma vocação ou ocupação que a pessoa está criando. */
export function Cara({
  ic,
  cor,
  on,
}: {
  ic: string;
  cor: string;
  on: (o: { ic?: string; cor?: string }) => void;
}) {
  const [ab, setAb] = useState(false);
  return (
    <div className="cx">
      <div className="lin nw ali">
        <Placa k={ic} c={cor} s={58} />
        <button type="button" className="b s" aria-expanded={ab} onClick={() => setAb(!ab)}>
          {ab ? 'Fechar símbolos' : 'Trocar símbolo'}
        </button>
      </div>
      <Cor v={cor} on={(c) => on({ cor: c })} />
      {ab && (
        <div className="rol">
          <PegaSim v={ic} c={cor} on={(k) => on({ ic: k })} />
        </div>
      )}
    </div>
  );
}
const Pega = ({ on }: { on: (k: string) => void }) => {
  const { close } = useApp();
  return (
    <Mod t="Escolher símbolo" w={720}>
      <PegaSim
        v=""
        on={(k) => {
          on(k);
          close();
        }}
      />
    </Mod>
  );
};
const R = ({
  l,
  v,
  a,
  b,
  on,
}: {
  l: string;
  v: number;
  a: number;
  b: number;
  on: (n: number) => void;
}) => (
  <label className="rg">
    <span className="lab">
      {l}
      <b>{v}</b>
    </span>
    <input type="range" min={a} max={b} value={v} onChange={(e) => on(Number(e.target.value))} />
  </label>
);
/** Colar símbolos na folha. dr: dá para arrastar com o dedo. */
export function ESim({ dr = true }: { dr?: boolean }) {
  const { f: f0, up, open, arr, setArr, setLado } = useApp(),
    f = f0!,
    l = f.sim ?? [],
    [ab, setAb] = useState(''),
    S = (g: (z: Sim[]) => Sim[]) => up('campo sim', (x) => ({ ...x, sim: g(x.sim ?? []) }) as F),
    M = (id: string, o: Partial<Sim>) => S((z) => z.map((q) => (q.id === id ? { ...q, ...o } : q))),
    abre = (id: string, v: boolean) => {
      setAb(id);
      if (dr && id) {
        setArr(`sim_${id}`);
        if (v) setLado('costas');
      } else if (dr) setArr(null);
    },
    poe = (k: string, c = '#d8a24a') => {
      const q: Sim = {
        id: uid(),
        k,
        c,
        x: 300 + (l.length % 5) * 90,
        y: 300,
        z: 90,
        r: 0,
        v: false,
        f: 0,
      };
      S((z) => [...z, q]);
      abre(q.id, false);
    },
    W = 2300,
    a =
      f.t === 'a'
        ? ([
            ['vocação', f.voc && caraV(f.voc)],
            ['ocupação', f.ocup && caraO(f.ocup)],
          ] as const)
        : [],
    sel = arr?.startsWith('sim_') ? arr.slice(4) : ab;
  return (
    <section className="cx">
      <h3>Símbolos na folha</h3>
      <p className="di">
        Cole quantos quiser{dr ? ', e arraste na folha para mudar de lugar' : ''}. São até 20.
      </p>
      <div className="lin">
        <button
          type="button"
          className="b s p"
          disabled={l.length >= 20}
          onClick={() => open(<Pega on={(k) => poe(k)} />)}
        >
          Pôr símbolo
        </button>
        {a.map(
          ([n, z]) =>
            z && (
              <button
                key={n}
                type="button"
                className="b s ico"
                disabled={l.length >= 20}
                onClick={() => poe(z.ic, z.cor)}
              >
                <Sy k={z.ic} s={18} />O da {n}
              </button>
            ),
        )}
      </div>
      {l.map((q) => {
        const o = sel === q.id;
        return (
          <div key={q.id} className="sml">
            <div className="lin nw ali">
              <Placa k={q.k} c={q.c} s={42} />
              <button
                type="button"
                className="b s"
                aria-expanded={o}
                onClick={() => abre(o ? '' : q.id, q.v)}
              >
                {o ? 'Fechar' : 'Mudar'}
              </button>
              <span className="flex-1">
                {simb(q.k)?.n}
                {q.v ? ', nas costas' : ''}
              </span>
              <IB
                n="x"
                s={17}
                t={`Tirar ${simb(q.k)?.n}`}
                on={() => {
                  S((z) => z.filter((w) => w.id !== q.id));
                  abre('', false);
                }}
              />
            </div>
            {o && (
              <div className="grid gap-3">
                <button
                  type="button"
                  className="b s jsf"
                  onClick={() => open(<Pega on={(k) => M(q.id, { k })} />)}
                >
                  <Ln n="lapis" s={16} />
                  Trocar desenho
                </button>
                <Cor v={q.c} on={(c) => M(q.id, { c })} />
                <Esc
                  l="Estilo"
                  o={
                    [
                      [0, 'Só a linha'],
                      [1, 'Com anel'],
                      [2, 'Selo cheio'],
                    ] as const
                  }
                  v={q.f}
                  on={(z) => M(q.id, { f: z })}
                />
                <R l="Tamanho" v={q.z} a={20} b={900} on={(z) => M(q.id, { z })} />
                <R l="Girar" v={q.r} a={-180} b={180} on={(r) => M(q.id, { r })} />
                <R l="Lado" v={q.x} a={0} b={W} on={(x) => M(q.id, { x })} />
                <R l="Altura" v={q.y} a={0} b={1700} on={(y) => M(q.id, { y })} />
                <Tg
                  l="Nas costas da folha"
                  v={q.v}
                  on={(v) => {
                    M(q.id, { v });
                    if (dr) setLado(v ? 'costas' : 'frente');
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
