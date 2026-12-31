import type { CSSProperties, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import type { Criado, Ficha, Recurso } from './tipos';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import ICONES from './icones';
import { DESENHO_DO_RECURSO } from './imagens';
import type { Contas } from './regras';

export const Contexto = createContext<DaFicha | null>(null);

/** O que todas as telas da ficha usam: ela, as contas dela e como mudar. */
export interface DaFicha {
  s: Ficha;
  c: Contas;
  /** O que a pessoa criou. */
  hb: Criado;
  setHb: (muda: (mesa: Criado) => Criado) => void;
  /** Muda a ficha. O motivo junta letras seguidas num desfazer só. */
  up: (motivo: string, muda: (antes: Ficha) => Ficha) => void;
  open: (tela: ReactNode) => void;
  close: () => void;
  toast: (recado: string) => void;
  go: (aba: string) => void;
}

export const useFicha = () => {
  const daFicha = useContext(Contexto);
  if (!daFicha) throw new Error('Fora da ficha');
  return daFicha;
};

export const Figura = ({ n, s = 20 }: { n: string; s?: number }) => (
  <svg
    viewBox="0 0 512 512"
    width={s}
    height={s}
    aria-hidden="true"
    style={{ flex: 'none' }}
    dangerouslySetInnerHTML={{ __html: ICONES[n] ?? ICONES.dado }}
  />
);

export const Simbolo = ({ k, s: _s = 24 }: { k: Recurso; s?: number }) => {
  const { s } = useFicha();
  if (s.tm.ic === 'li') {
    return (
      <span className={`sbl ${k}`}>
        <Figura n={{ pv: 'vida', san: 'mente', pm: 'magia', sorte: 'sorte' }[k]} s={_s * 0.78} />
      </span>
    );
  } else {
    return (
      <img
        className="sb"
        src={DESENHO_DO_RECURSO[k]}
        alt=""
        width={_s}
        height={_s}
        style={{ width: _s, height: _s, flex: 'none' }}
      />
    );
  }
};

const TRACOS = {
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.500v.1',
  tinta:
    'M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18a3 3 0 003-3c0-5.500-4-10-9-10zM7.500 11v.1M10 7.300v.1M14.500 7.300v.1',
  x: 'M5 5l14 14M19 5L5 19',
  mais: 'M12 5v14M5 12h14',
  lapis: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  volta: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  esq: 'M15 5l-7 7 7 7',
  baixo: 'M6 9l6 6 6-6',
  busca: 'M10.500 4a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L20 20',
  estrela:
    'M12 3l2.700 5.900 6.300.700-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.700z',
};

export const Traco = ({ n, s = 20, f }: { n: keyof typeof TRACOS; s?: number; f?: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    width={s}
    height={s}
    fill={f ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ flex: 'none' }}
  >
    <path d={TRACOS[n]} />
  </svg>
);

export const BotaoIcone = ({
  n,
  t,
  on,
  d,
}: {
  n: keyof typeof TRACOS;
  t: string;
  on: () => void;
  d?: boolean;
}) => (
  <button type="button" className="ib" title={t} aria-label={t} onClick={on} disabled={d}>
    <Traco n={n} />
  </button>
);

type SemValor<T> = Omit<T, 'value' | 'onChange' | 'v' | 'on'>;
type PropsDeTexto = {
  v: string;
  on: (valor: string) => void;
  /** Várias linhas. */
  area?: boolean;
  rows?: number;
} & SemValor<HTMLAttributes<HTMLElement>> &
  Pick<InputHTMLAttributes<HTMLElement>, 'placeholder' | 'maxLength' | 'list' | 'disabled'>;

export const Texto = ({ v, on, area, rows, ...r }: PropsDeTexto) =>
  area ? (
    <textarea rows={rows} value={v} onChange={(evento) => on(evento.target.value)} {...r} />
  ) : (
    <input value={v} onChange={(evento) => on(evento.target.value)} {...r} />
  );

export function Numero({
  v,
  on,
  min = 0,
  max = 99999999,
  ...d
}: {
  v: number;
  on: (valor: number) => void;
  min?: number;
  max?: number;
  className?: string;
  'aria-label'?: string;
}) {
  const [rascunho, setRascunho] = useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode={min < 0 ? 'text' : 'decimal'}
      value={rascunho ?? String(v).replace('.', ',')}
      onFocus={(evento) => evento.target.select()}
      onBlur={() => setRascunho(null)}
      onChange={(evento) => {
        setRascunho(evento.target.value);
        const lido = parseFloat(evento.target.value.replace(',', '.').replace('−', '-'));
        on(Number.isFinite(lido) ? Math.max(min, Math.min(max, lido)) : Math.max(min, 0));
      }}
      {...d}
    />
  );
}

export const Campo = ({
  l,
  children,
  className = '',
}: {
  l: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <label className={`block min-w-0 ${className}`}>
    <span className="lab">{l}</span>
    {children}
  </label>
);

export const Painel = ({
  t,
  end,
  children,
}: {
  t: ReactNode;
  end?: ReactNode;
  children?: ReactNode;
}) => (
  <section className="pan">
    <div className="pt">
      <h2>{t}</h2>
      {end}
    </div>
    {children}
  </section>
);

export function Janela({
  t,
  children,
  foot,
  w = 640,
  on,
  full,
}: {
  t: string;
  children?: ReactNode;
  foot?: ReactNode;
  w?: number;
  on?: () => void;
  full?: boolean;
}) {
  const { close } = useFicha();
  const h = on ?? close;
  const p = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    p.current?.focus();
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = rolagem;
      antes?.focus?.();
    };
  }, []);
  return (
    <div
      className="mbg"
      onMouseDown={(evento) => evento.target === evento.currentTarget && !full && h()}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') {
          evento.stopPropagation();
          h();
        }
      }}
    >
      <div
        className="mod"
        ref={p}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t}
        style={{ maxWidth: w, ...(full ? { height: 'min(92dvh,900px)' } : {}) }}
      >
        <header>
          <h2>{t}</h2>
          <BotaoIcone n="x" t="Fechar" on={h} />
        </header>
        <div className="bd">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </div>
  );
}

const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const acha = (busca: string, ...textos: (string | undefined)[]) => {
  const tudo = semAcento(textos.filter(Boolean).join(' '));
  return semAcento(busca)
    .split(/\s+/)
    .every((item) => tudo.includes(item));
};

export const Busca = ({
  v,
  on,
  p = 'Buscar',
}: {
  v: string;
  on: (valor: string) => void;
  p?: string;
}) => (
  <div className="relative flex-[1_1_200px]">
    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 dim pointer-events-none">
      <Traco n="busca" s={17} />
    </span>
    <input
      className="!pl-9"
      aria-label={p}
      placeholder={p}
      value={v}
      onChange={(evento) => on(evento.target.value)}
    />
  </div>
);

export function Dobra({ t, children, ex }: { t: ReactNode; children?: ReactNode; ex?: ReactNode }) {
  const [r, setR] = useState(false);
  return (
    <div className="dob">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="lk flex-1 min-w-0 flex items-center gap-2 py-2.5"
          aria-expanded={r}
          onClick={() => setR(!r)}
        >
          <span className="dim" style={{ transform: r ? 'rotate(180deg)' : undefined }}>
            <Traco n="baixo" s={16} />
          </span>
          <span className="min-w-0 flex-1">{t}</span>
        </button>
        {ex}
      </div>
      {r && <div className="pb-3 pl-6 dim2">{children}</div>}
    </div>
  );
}

export const Niveis = ({ l, i }: { l: (readonly [string, string])[]; i: number }) => (
  <div className="nvs">
    {l.map(([chave, nome], i2) => (
      <span key={chave} className={i2 === i ? `on q${l.length === 4 && i2 === 3 ? 4 : i2}` : ''}>
        {chave}
        <small>{nome}</small>
      </span>
    ))}
  </div>
);

/** Cores e medidas que o estilo lê. */
export const estilo = (variaveis: Record<`--${string}`, string>) => variaveis as CSSProperties;
