/* Peças comuns. */
import {
  createContext,
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ICP, type Dd } from './base';
import { FORMA, SIMB, etqPts } from './traco';
import type { Folha } from './folhas';
import type { C, F, Mesa, S } from './tipos';
export interface Cfg {
  leve: boolean;
  modo: '' | 'folha' | 'cartao';
}
export type Tela = 'bib' | 'criar' | 'criat' | 'mesa' | 'habs' | 'regras';
export interface App {
  f: F | null;
  up: (l: string, g: (f: F) => F) => void;
  upS: (l: string, g: (s: S) => S) => void;
  undo: () => void;
  upC: (l: string, g: (c: C) => C) => void;
  open: (n: ReactNode) => void;
  close: () => void;
  toast: (t: string) => void;
  mesa: Mesa;
  setMesa: (g: (m: Mesa) => Mesa) => void;
  edita: (a: string) => void;
  arr: string | null;
  setArr: (k: string | null) => void;
  setLado: (l: 'frente' | 'costas') => void;
  nova: (f: F, guia?: boolean, aba?: string | null) => void;
  ir: (t: Tela) => void;
  lista: () => { id: string; f: F }[];
  abre: (id: string) => void;
  /** Mostra a folha inteira de uma ficha que não é da pessoa, sem copiar. */
  ver: (f: F) => void;
  troca: (id: string, f: F) => void;
  /** Só a rodada está na tela: não há onde abrir outra ficha para editar. */
  curta?: boolean;
}
export const Ctx = createContext<App>(null as unknown as App),
  useApp = () => useContext(Ctx),
  est = (o: Record<string, string | number>) => o as CSSProperties;
/** Cor da ficha, e a letra que se lê em cima dela. */
export const cvar = (c: string) =>
  est({
    '--c': c,
    '--e':
      parseInt(c.slice(1, 3), 16) * 0.3 +
        parseInt(c.slice(3, 5), 16) * 0.59 +
        parseInt(c.slice(5, 7), 16) * 0.11 >
      130
        ? '#0b0705'
        : '#fff',
  });
const LN: Record<string, string> = {
  sorte: 'M4 12a8 8 0 0113.700-5.600L20 9M20 4v5h-5M20 12a8 8 0 01-13.700 5.600L4 15M4 20v-5h5',
  rit: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 5l6 10.500H6zM12 19L6 8.500h12z',
  prog: 'M4 20h4v-4h4v-4h4V8h4V4',
  arr: 'M6 21V4h12v17M4 21h16M12 4l-2 5 3 3-2.500 4L12 21',
  hat: 'M5 5h14v10H5zM2.500 19h19M9 8.500L7.500 10 9 11.500M15 8.500l1.500 1.500L15 11.500',
  has: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9.500 9.500a2.500 2.500 0 113.500 2.300c-.7.400-1 .9-1 1.700M12 16.500v.1',
  equ: 'M3 20h18M12 20v-6M4 9l16 4M12 4a2 2 0 100 4 2 2 0 000-4zM12 8v5',
  esc: 'M3 20L10 6l4 7 2-3 5 10zM10 6V3l3 1.500L10 6',
  alc: 'M12 21V8M7 12l5-5 5 5M4 3h16',
  sus: 'M4 6h16v5H4zM8 11v4a4 4 0 008 0v-4M12 19v2',
  lista: 'M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M11 6h9M11 12h9M11 18h9',
  corre:
    'M14 5a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM5 12l4-4 4 1 2 4 4 1M13 9l-3 5 3 3v5M10 14l-2 4H4',
  some: 'M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6zM4 4l16 16',
  id: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 20c1-4 4-6 8-6s7 2 8 6',
  num: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500',
  per: 'M5 6l1.500 1.500L9 5M5 12l1.500 1.500L9 11M5 18l1.500 1.500L9 17M12 6h8M12 12h8M12 18h8',
  vida: 'M12 20C4 14 3 10 4 7.500 5.500 4 10 4 12 8c2-4 6.500-4 8-.500 1 2.500 0 6.500-8 12.500z',
  hab: 'M12 3l2.600 6.400L21 12l-6.400 2.600L12 21l-2.600-6.400L3 12l6.400-2.600z',
  itens: 'M6 9h12l1 11H5zM9 9V6a3 3 0 016 0v3',
  costas: 'M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM9 8h6M9 12h6',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 8.500v.1',
  vis: 'M12 3a9 9 0 100 18c2 0 2-1.500 1.500-2.500-.7-1.500.3-3 2-3H18a3 3 0 003-3c0-5-4-9.500-9-9.500zM7.500 12v.1M9 7.800v.1M14 7v.1',
  ac: 'M5 19L17 5l2 0 0 2L7 19zM4 14l6 6',
  est: 'M6 21V4h11l-2.500 4L17 12H6',
  ok: 'M5 12.500l4.500 4.500L19 7',
  olho: 'M2.500 12c5-7 14-7 19 0-5 7-14 7-19 0zM12 9a3 3 0 100 6 3 3 0 000-6z',
  cad: 'M7 11V8a5 5 0 0110 0v3M5 11h14v9H5zM12 14v3',
  livro: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13',
  lupa: 'M10.500 4a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L20 20',
  casa: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
  igreja: 'M12 2v6M9.500 4.500h5M6 21V12l6-4 6 4v9zM10.500 21v-4h3v4',
  corpo: 'M12 4a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM12 9v7M7 12h10M12 16l-4 5M12 16l4 5',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  mapa: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
  porta: 'M6 21V3h12v18M4 21h16M14.500 12v.1',
  carro: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2',
  arv: 'M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4',
  ferr: 'M14 4a4.500 4.500 0 00-4 6.500L4 17l3 3 6.500-6a4.500 4.500 0 006-5.500L17 11l-3-1-1-3z',
  x: 'M5 5l14 14M19 5L5 19',
  esq: 'M15 5l-7 7 7 7',
  dir: 'M9 6l6 6-6 6',
  volta: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  busca: 'M10.500 4a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L20 20',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.500v.1',
  sobe: 'M6 15l6-6 6 6',
  desce: 'M6 9l6 6 6-6',
  lapis: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  fav: 'M12 4l2.500 5.300 5.800.7-4.300 4 1.200 5.800L12 17l-5.200 2.800L8 14 3.700 10l5.800-.7z',
};
export const Ln = ({ n, s = 20, on }: { n: string; s?: number; on?: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    width={s}
    height={s}
    fill={on ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="1.900"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ flex: 'none' }}
  >
    <path d={LN[n]} />
  </svg>
);
/** Desenho da perícia. */
export const Ic = ({ k, s = 20 }: { k: string; s?: number }) => (
  <svg
    viewBox="0 0 24 24"
    width={s}
    height={s}
    className="ic"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.700"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={ICP[k] ?? LN.hab} />
  </svg>
);
export const IB = ({
  n,
  t,
  on,
  d,
  s = 20,
  a,
}: {
  n: string;
  t: string;
  on: () => void;
  d?: boolean;
  s?: number;
  a?: boolean;
}) => (
  <button
    type="button"
    className={`ib${a ? ' on' : ''}`}
    title={t}
    aria-label={t}
    onClick={on}
    disabled={d}
  >
    <Ln n={n} s={s} on={a} />
  </button>
);
/** Um dado da ficha, no formato certo. */
export const Dado = ({
  d,
  s = 30,
  v,
  c = '',
}: {
  d: Dd;
  s?: number;
  v?: number | string;
  c?: string;
}) => (
  <svg
    viewBox="-60 -60 120 120"
    width={s}
    height={s}
    className={`dd ${c}`}
    role="img"
    aria-label={`d${d}`}
  >
    <path d={FORMA[d]} />
    <text
      y={d === 4 ? 35 : 20}
      textAnchor="middle"
      fontFamily="Krona One"
      fontSize={String(v ?? d).length > 1 ? 44 : 54}
    >
      {v ?? d}
    </text>
  </svg>
);
export const Sb = ({ k, s = 18 }: { k: string; s?: number }) => (
  <svg viewBox="0 0 100 100" width={s} height={s} className="sb" aria-hidden="true">
    <path d={SIMB[k] ?? SIMB.p} fillRule="evenodd" fill="currentColor" />
  </svg>
);
/** Etiqueta rasgada. */
export const Etq = ({
  children,
  v = 0,
  c = '',
}: {
  children: ReactNode;
  v?: number;
  c?: string;
}) => (
  <span className={`etq ${c}`} style={{ clipPath: `polygon(${etqPts(v)})` }}>
    {children}
  </span>
);
export const Pn = ({
  t,
  v = 0,
  end,
  children,
  c = '',
  i,
}: {
  t: string;
  v?: number;
  end?: ReactNode;
  children: ReactNode;
  c?: string;
  i?: () => void;
}) => (
  <section className={`pn ${c}`}>
    <header>
      <h2>
        <Etq v={v}>{t}</Etq>
      </h2>
      {i && <IB n="info" t="Como funciona" on={i} />}
      <span className="pne">{end}</span>
    </header>
    {children}
  </section>
);
const cEsc = { f: () => {} };
export function Mod({
  t,
  children,
  foot,
  w = 640,
  on,
}: {
  t: string;
  children: ReactNode;
  foot?: ReactNode;
  w?: number;
  on?: () => void;
}) {
  const { close } = useApp(),
    c = on ?? close,
    r = useRef<HTMLDivElement>(null);
  cEsc.f = c;
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cEsc.f();
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    const a = document.activeElement as HTMLElement | null;
    r.current?.focus({ preventScroll: true });
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = o;
      a?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div className="mbg" onMouseDown={(e) => e.target === e.currentTarget && c()}>
      <div
        className="mod"
        ref={r}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t}
        style={{ maxWidth: w }}
      >
        <header>
          <h2>
            <Etq v={1}>{t}</Etq>
          </h2>
          <IB n="x" t="Fechar" on={c} />
        </header>
        <div className="bd">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </div>
  );
}
export const Tx = ({
  v,
  on,
  area,
  ...p
}: {
  v: string;
  on: (v: string) => void;
  area?: boolean;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
  rows?: number;
  list?: string;
  maxLength?: number;
}) =>
  area ? (
    <textarea value={v} onChange={(e) => on(e.target.value)} {...p} />
  ) : (
    <input value={v} onChange={(e) => on(e.target.value)} {...p} />
  );
export const Fd = ({ l, children, c = '' }: { l: string; children: ReactNode; c?: string }) => (
  <label className={`fd ${c}`}>
    <span className="lab">{l}</span>
    {children}
  </label>
);
export const Ps = ({
  l,
  v,
  on,
  a = 0,
  b = 99,
  h,
}: {
  l: string;
  v: number;
  on: (n: number) => void;
  a?: number;
  b?: number;
  h?: boolean;
}) => (
  <div className="ps">
    {!h && <span className="lab">{l}</span>}
    <div>
      <button type="button" aria-label={`${l}: menos`} disabled={v <= a} onClick={() => on(v - 1)}>
        −
      </button>
      <input
        aria-label={l}
        inputMode="numeric"
        value={v}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/[^\d-]/g, ''), 10);
          on(Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : a);
        }}
      />
      <button type="button" aria-label={`${l}: mais`} disabled={v >= b} onClick={() => on(v + 1)}>
        +
      </button>
    </div>
  </div>
);
export const Esc = <T extends string | number>({
  l,
  o,
  v,
  on,
}: {
  l?: string;
  o: readonly (readonly [T, string])[];
  v: T;
  on: (v: T) => void;
}) => (
  <div>
    {l && <p className="lab">{l}</p>}
    <div className="lin">
      {o.map(([k, n]) => (
        <button
          key={String(k)}
          type="button"
          className={`b s${v === k ? ' sel' : ''}`}
          aria-pressed={v === k}
          onClick={() => on(k)}
        >
          {n}
        </button>
      ))}
    </div>
  </div>
);
/** Escolhe o dado tocando na forma. */
export const EscD = ({
  l,
  v,
  on,
  o,
}: {
  l: string;
  v: Dd;
  on: (d: Dd) => void;
  o: readonly Dd[];
}) => (
  <div className="ed" role="group" aria-label={l}>
    {o.map((d) => (
      <button
        key={d}
        type="button"
        className={v === d ? 'on' : ''}
        aria-pressed={v === d}
        aria-label={`d${d}`}
        onClick={() => on(d)}
      >
        <Dado d={d} s={32} />
      </button>
    ))}
  </div>
);
export const Tg = ({
  l,
  v,
  on,
  x,
}: {
  l: ReactNode;
  v: boolean;
  on: (v: boolean) => void;
  x?: string;
}) => (
  <button
    type="button"
    className={`tg${v ? ' on' : ''}`}
    role="switch"
    aria-checked={v}
    onClick={() => on(!v)}
  >
    <i />
    <span>
      {l}
      {x && <small>{x}</small>}
    </span>
  </button>
);
export const Busca = ({
  v,
  on,
  p = 'Buscar',
}: {
  v: string;
  on: (v: string) => void;
  p?: string;
}) => (
  <div className="bus">
    <Ln n="busca" s={17} />
    <input aria-label={p} placeholder={p} value={v} onChange={(e) => on(e.target.value)} />
  </div>
);
const nr = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export const hit = (q: string, ...t: string[]) => {
  const h = nr(t.join(' '));
  return nr(q)
    .split(/\s+/)
    .every((w) => h.includes(w));
};
/** Opções de tocar. Com soma, junta no texto. */
export const Ops = ({
  o,
  v = '',
  on,
  ab,
}: {
  o: string[];
  v?: string;
  on: (t: string) => void;
  ab?: boolean;
}) => {
  const l = (
    <div className="lin">
      {o.map((q) => (
        <button
          key={q}
          type="button"
          className={`ch${v && v.includes(q) ? ' on' : ''}`}
          onClick={() => on(q)}
        >
          {q.replace(/\*/g, '')}
        </button>
      ))}
    </div>
  );
  return ab ? (
    <div className="opa">{l}</div>
  ) : (
    <details className="ops">
      <summary>Ver opções</summary>
      {l}
    </details>
  );
};
export const Seg = <T extends string>({
  o,
  v,
  on,
}: {
  o: readonly (readonly [T, string])[];
  v: T;
  on: (v: T) => void;
}) => (
  <div className="sg">
    {o.map(([k, n]) => (
      <button
        key={k}
        type="button"
        className={v === k ? 'on' : ''}
        aria-pressed={v === k}
        onClick={() => on(k)}
      >
        {n}
      </button>
    ))}
  </div>
);
/** Texto com destaque, dado e símbolo no meio. */
export const Ric = ({ t }: { t: string }) => (
  <>
    {t.split('\n').map((l, i) => {
      let b = false;
      const top = /^\s*-\s+/.test(l);
      return (
        <p key={i} className={top ? 'top' : ''}>
          {l
            .replace(/^\s*-\s+/, '')
            .split(/(\*|\[\d+\]|\{\w\})/)
            .map((q, j) => {
              if (q === '*') {
                b = !b;
                return null;
              }
              const m = q.match(/^\[(\d+)\]$/),
                g = q.match(/^\{(\w)\}$/);
              return m && FORMA[Number(m[1]) as Dd] ? (
                <Dado key={j} d={Number(m[1]) as Dd} s={22} />
              ) : g ? (
                <Sb key={j} k={g[1]} s={16} />
              ) : b ? (
                <b key={j}>{q}</b>
              ) : (
                <span key={j}>{q}</span>
              );
            })}
        </p>
      );
    })}
  </>
);
const Cam = memo(({ h }: { h: string }) => <g dangerouslySetInnerHTML={{ __html: h }} />);
let ni = 0;
/** A folha desenhada. on recebe o que foi tocado. */
export function FolhaV({
  f,
  on,
  t,
  arr,
}: {
  f: Folha;
  on?: (a: string) => void;
  t: string;
  arr?: {
    sel: string;
    pega: (k: string) => void;
    move: (k: string, dx: number, dy: number) => void;
  };
}) {
  const sfx = useMemo(() => `_${ni++}`, []),
    cs = useMemo(
      () =>
        f.c.map((q) =>
          q
            .replace(/ id="([\w]+)"/g, ` id="$1${sfx}"`)
            .replace(/url\(#([\w]+)\)/g, `url(#$1${sfx})`),
        ),
      [f, sfx],
    ),
    g = useRef<{ k: string; x: number; y: number; q: number } | null>(null);
  useEffect(() => {
    document
      .querySelectorAll('.fol .bq')
      .forEach((e) => e.classList.toggle('sel', e.getAttribute('data-b') === arr?.sel));
  }, [arr?.sel, cs]);
  return (
    <svg
      className={`fol${f.h > f.w ? ' alta' : ''}${arr ? ' ari' : ''}`}
      style={{ aspectRatio: `${f.w}/${f.h}` }}
      viewBox={`0 0 ${f.w} ${f.h}`}
      role="img"
      aria-label={t}
      onClick={(e) => {
        if (arr) return;
        const a = (e.target as Element).getAttribute?.('data-a');
        if (a && on) on(a);
      }}
      onPointerDown={(e) => {
        const k = arr && (e.target as Element).getAttribute?.('data-b');
        if (!k) return;
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        g.current = { k, x: e.clientX, y: e.clientY, q: f.w / r.width };
        e.currentTarget.setPointerCapture(e.pointerId);
        arr.pega(k);
      }}
      onPointerMove={(e) => {
        const d = g.current;
        if (!d || !arr) return;
        const dx = Math.round((e.clientX - d.x) * d.q),
          dy = Math.round((e.clientY - d.y) * d.q);
        if (!dx && !dy) return;
        d.x += dx / d.q;
        d.y += dy / d.q;
        arr.move(d.k, dx, dy);
      }}
      onPointerUp={() => {
        g.current = null;
      }}
      onPointerCancel={() => {
        g.current = null;
      }}
    >
      {cs.map((h, i) => (
        <Cam key={i} h={h} />
      ))}
      {on && !arr && <g className="tq" dangerouslySetInnerHTML={{ __html: f.toque }} />}
    </svg>
  );
}
export const Info = ({ t, children }: { t: string; children: ReactNode }) => (
  <Mod t={t} w={520}>
    <div className="ric">{children}</div>
  </Mod>
);
