import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import ICONES from './icones';
import { figura } from './imagens';
import type { Contas } from './regras';
import type { Criado, Ficha } from './tipos';

/** O que as telas da ficha usam: ela, as contas dela e como mudar. */
export interface DaFicha {
  s: Ficha;
  c: Contas;
  /** Muda a ficha. O motivo junta letras seguidas num desfazer só. */
  up: (motivo: string, muda: (antes: Ficha) => Ficha) => void;
}
/** O que todas as telas usam: abrir uma janela, dar um recado e o que foi criado na mesa. */
export interface DoPalco {
  open: (tela: ReactNode) => void;
  close: () => void;
  toast: (recado: string) => void;
  hb: Criado;
  setHb: (muda: (antes: Criado) => Criado) => void;
}
export const ContextoDaFicha = createContext<DaFicha | null>(null);
export const ContextoDoPalco = createContext<DoPalco | null>(null);

export const useFicha = () => {
  const daFicha = useContext(ContextoDaFicha);
  if (!daFicha) throw new Error('Fora da ficha');
  return daFicha;
};
export const usePalco = () => {
  const palco = useContext(ContextoDoPalco);
  if (!palco) throw new Error('Fora da ficha');
  return palco;
};

/** O cartão de cada parte da folha. */
export const Cartao = ({
  t,
  children,
  className = '',
}: {
  t?: string;
  children: ReactNode;
  className?: string;
}) => (
  <section className={`card ${className}`} aria-label={t}>
    <div className="in">
      <span className="grain" />
      {t && (
        <>
          <h2>{t}</h2>
          <div className="rule" />
        </>
      )}
      {children}
    </div>
  </section>
);

/** A faixa de palavras que corre. */
export const Faixa = ({ palavras }: { palavras: readonly string[] }) => (
  <div className="ticker" aria-hidden="true">
    <div className="trk">
      {[0, 1, 2, 3].flatMap((volta) =>
        palavras.map((palavra, i) => [
          <span key={`${volta}${palavra}`} className={['g', 's', 'c'][i % 3]}>
            {palavra}
          </span>,
          <i key={`${volta}${palavra}.`}>•</i>,
        ]),
      )}
    </div>
  </div>
);

export const Desenho = ({ n, className }: { n: string; className?: string }) => (
  <img className={className} src={figura(n)} alt="" />
);

export const Figura = ({ n, s = 20 }: { n: string; s?: number }) => (
  <svg
    viewBox="0 0 512 512"
    width={s}
    height={s}
    fill="currentColor"
    aria-hidden="true"
    style={{ flex: 'none' }}
    dangerouslySetInnerHTML={{ __html: ICONES[n] ?? ICONES.bicho }}
  />
);

type Resto<T extends 'input' | 'textarea'> = Omit<ComponentProps<T>, 'value' | 'onChange'>;

export const Texto = ({
  v,
  on,
  ...resto
}: { v: string; on: (valor: string) => void } & Resto<'input'>) => (
  <input value={v} onChange={(evento) => on(evento.target.value)} {...resto} />
);
export const Area = ({
  v,
  on,
  ...resto
}: { v: string; on: (valor: string) => void } & Resto<'textarea'>) => (
  <textarea value={v} onChange={(evento) => on(evento.target.value)} {...resto} />
);

/** Um número que dá para apagar enquanto se escreve. */
export function Numero({
  v,
  on,
  min = 0,
  max = 99,
  vazio,
  ...resto
}: {
  v: number;
  on: (valor: number) => void;
  min?: number;
  max?: number;
  /** Mostra o campo vazio quando é zero. */
  vazio?: boolean;
} & Omit<Resto<'input'>, 'min' | 'max'>) {
  const [rascunho, setRascunho] = useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode={min < 0 ? 'text' : 'numeric'}
      value={rascunho ?? (vazio && !v ? '' : String(v))}
      onFocus={(evento) => evento.target.select()}
      onBlur={() => setRascunho(null)}
      onChange={(evento) => {
        setRascunho(evento.target.value);
        const lido = parseInt(evento.target.value.replace('−', '-'), 10);
        on(Number.isFinite(lido) ? Math.max(min, Math.min(max, lido)) : Math.max(min, 0));
      }}
      {...resto}
    />
  );
}

/** Menos, valor, mais. */
export const Conta = ({
  l,
  v,
  on,
  min = 0,
  max = 99,
  children,
}: {
  l: string;
  v: number;
  on: (valor: number) => void;
  min?: number;
  max?: number;
  children?: ReactNode;
}) => (
  <div className="cnt" role="group" aria-label={l}>
    <button aria-label={`${l}: menos 1`} disabled={v <= min} onClick={() => on(v - 1)}>
      −
    </button>
    <span className="vv">{children ?? v}</span>
    <button aria-label={`${l}: mais 1`} disabled={v >= max} onClick={() => on(v + 1)}>
      +
    </button>
  </div>
);

export const Campo = ({
  l,
  children,
  className,
}: {
  l: string;
  children: ReactNode;
  className?: string;
}) => (
  <label className={className}>
    <span className="nome">{l}</span>
    {children}
  </label>
);

export const Dobra = ({
  t,
  children,
  className = '',
  comeca = false,
}: {
  t: string;
  children: ReactNode;
  className?: string;
  /** Já aberta. */
  comeca?: boolean;
}) => {
  const [aberta, setAberta] = useState(comeca);
  return (
    <details
      className={`pdet ${className}`}
      open={aberta}
      onToggle={(evento) => setAberta(evento.currentTarget.open)}
    >
      <summary>▾ {t}</summary>
      {aberta && <div className="pdetbody">{children}</div>}
    </details>
  );
};

export function Janela({
  t,
  children,
  pe,
  w,
}: {
  t: string;
  children: ReactNode;
  /** Os botões do fim, que ficam à vista. */
  pe?: ReactNode;
  w?: number;
}) {
  const { close } = usePalco();
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caixa.current?.focus();
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = rolagem;
      antes?.focus?.();
    };
  }, []);
  return (
    <div
      className="invmodal on"
      onMouseDown={(evento) => evento.target === evento.currentTarget && close()}
      onKeyDown={(evento) => {
        if (evento.key !== 'Escape') return;
        evento.stopPropagation();
        close();
      }}
    >
      <div
        className="invmbox"
        ref={caixa}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t}
        style={w ? { maxWidth: w } : undefined}
      >
        <button className="mclose" aria-label="Fechar" onClick={close}>
          ✕
        </button>
        <h3 className="fmh">{t}</h3>
        {children}
        {pe && <div className="linha fim pe">{pe}</div>}
      </div>
    </div>
  );
}

const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export const acha = (busca: string, ...textos: string[]) => {
  const tudo = semAcento(textos.join(' '));
  return semAcento(busca)
    .split(/\s+/)
    .every((palavra) => tudo.includes(palavra));
};
