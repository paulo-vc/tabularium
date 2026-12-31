import { useEffect, useRef, useState } from 'react';

/**
 * Caixas de diálogo da própria ficha.
 * window.prompt e window.confirm são bloqueados em páginas dentro de iframes
 * (como as de pré-visualização), então os botões que dependiam deles não faziam nada.
 */

type Req =
  | {
      kind: 'text';
      title: string;
      label?: string;
      placeholder?: string;
      initial?: string;
      confirmLabel?: string;
      resolve: (v: string | null) => void;
    }
  | {
      kind: 'confirm';
      title: string;
      message?: string;
      confirmLabel?: string;
      danger?: boolean;
      resolve: (v: boolean) => void;
    };

let open: ((r: Req) => void) | null = null;

export function askText(o: {
  title: string;
  label?: string;
  placeholder?: string;
  initial?: string;
  confirmLabel?: string;
}): Promise<string | null> {
  return new Promise((resolve) => {
    if (!open) return resolve(window.prompt(o.title, o.initial ?? ''));
    open({ kind: 'text', ...o, resolve });
  });
}

export function askConfirm(o: {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    if (!open) return resolve(window.confirm(o.message ? `${o.title}\n\n${o.message}` : o.title));
    open({ kind: 'confirm', ...o, resolve });
  });
}

export function DialogHost() {
  const [req, setReq] = useState<Req | null>(null);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    open = (r) => {
      setText(r.kind === 'text' ? (r.initial ?? '') : '');
      setReq(r);
    };
    return () => {
      open = null;
    };
  }, []);

  useEffect(() => {
    if (req?.kind === 'text') setTimeout(() => inputRef.current?.focus(), 30);
  }, [req]);

  if (!req) return null;

  const close = (value: string | boolean | null) => {
    if (req.kind === 'text') req.resolve(typeof value === 'string' ? value : null);
    else req.resolve(value === true);
    setReq(null);
  };
  const ok = () =>
    req.kind === 'text' ? (text.trim() ? close(text.trim()) : undefined) : close(true);
  const danger = req.kind === 'confirm' && req.danger;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onMouseDown={(e) => e.target === e.currentTarget && close(null)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close(null);
        if (e.key === 'Enter' && req.kind === 'confirm') ok();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={req.title}
    >
      <div
        className="w-full max-w-md border p-5"
        style={{
          background: 'var(--pan)',
          borderColor: 'var(--ln2)',
          borderRadius: '4px',
          color: 'var(--ink)',
        }}
      >
        <h3 className="fc text-[16px] font-bold">{req.title}</h3>
        {req.kind === 'confirm' && req.message && (
          <p className="mt-2 text-[16px] leading-relaxed" style={{ color: 'var(--dim)' }}>
            {req.message}
          </p>
        )}
        {req.kind === 'text' && (
          <label className="mt-3 block">
            {req.label && (
              <span
                className="mb-1 block text-[15px] font-semibold"
                style={{ color: 'var(--dim)' }}
              >
                {req.label}
              </span>
            )}
            <input
              ref={inputRef}
              value={text}
              placeholder={req.placeholder}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && ok()}
              className="w-full border px-3 py-2 text-[16px] focus:outline-none"
              style={{
                background: 'var(--bg)',
                borderColor: 'var(--ln2)',
                color: 'var(--ink)',
                borderRadius: '4px',
              }}
            />
          </label>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={() => close(null)}
            className="border px-3 py-1.5 text-[15px] font-semibold"
            style={{ borderColor: 'var(--ln2)', color: 'var(--dim)', borderRadius: '4px' }}
          >
            Cancelar
          </button>
          <button
            onClick={ok}
            disabled={req.kind === 'text' && !text.trim()}
            className="px-3 py-1.5 text-[15px] font-semibold disabled:opacity-40"
            style={{
              borderRadius: '4px',
              background: danger ? '#b33a3a' : 'var(--on)',
              color: danger ? '#fff' : 'var(--onk)',
            }}
          >
            {req.confirmLabel ?? (req.kind === 'text' ? 'OK' : 'Confirmar')}
          </button>
        </div>
      </div>
    </div>
  );
}
