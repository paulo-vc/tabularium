import type { Pedido } from './tipos';
import { useEffect, useState } from 'react';

type Aberto = Pedido & { responde: (sim: boolean) => void };
let abre: ((pedido: Aberto) => void) | null = null;

/** Pergunta antes de fazer o que não tem volta. */
export const confirma = (pedido: Pedido) =>
  new Promise<boolean>((responde) => {
    if (abre) abre({ ...pedido, responde });
    else responde(window.confirm([pedido.title, pedido.message].filter(Boolean).join('\n\n')));
  });

export function Confirmacao() {
  const [pedido, setPedido] = useState<Aberto | null>(null);
  useEffect(() => {
    abre = setPedido;
    return () => {
      abre = null;
    };
  }, []);
  if (!pedido) {
    return null;
  }
  const responde = (sim: boolean) => {
    pedido.responde(sim);
    setPedido(null);
  };
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onMouseDown={(evento) => evento.target === evento.currentTarget && responde(false)}
      onKeyDown={(evento) => evento.key === 'Escape' && responde(false)}
      role="dialog"
      aria-modal="true"
      aria-label={pedido.title}
    >
      <div
        className="w-full max-w-md border p-5"
        style={{ background: 'var(--sol)', borderColor: 'var(--ln2)', borderRadius: '4px' }}
      >
        <h3 className="text-[16px] font-bold">{pedido.title}</h3>
        {pedido.message && <p className="dim mt-2 text-[16px] leading-relaxed">{pedido.message}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="b" autoFocus onClick={() => responde(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="b p"
            style={pedido.danger ? { background: '#b33a3a', color: '#fff' } : undefined}
            onClick={() => responde(true)}
          >
            {pedido.confirmLabel ?? 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}
