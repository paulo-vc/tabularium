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
      className="invmodal on acima"
      onMouseDown={(evento) => evento.target === evento.currentTarget && responde(false)}
      onKeyDown={(evento) => evento.key === 'Escape' && responde(false)}
      role="dialog"
      aria-modal="true"
      aria-label={pedido.title}
    >
      <div className="invmbox">
        <h3 className="fmh">{pedido.title}</h3>
        {pedido.message && <p className="texto">{pedido.message}</p>}
        <div className="linha fim">
          <button type="button" className="tbtn" autoFocus onClick={() => responde(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className={`tbtn forte${pedido.danger ? ' perigo' : ''}`}
            onClick={() => responde(true)}
          >
            {pedido.confirmLabel ?? 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}
