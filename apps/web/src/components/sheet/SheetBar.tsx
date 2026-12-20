import type { RollMode } from '@tabula/domain';
import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import './sheet-bar.css';

/** Guarda em `--x` e `--w` onde está o item escolhido: a marca desliza até ele. */
function useSlide(active: string, count: number) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const place = () => {
      const chosen = element.querySelector<HTMLElement>(
        '[aria-selected="true"], [aria-pressed="true"]',
      );
      if (!chosen) return;
      element.style.setProperty('--x', `${chosen.offsetLeft}px`);
      element.style.setProperty('--w', `${chosen.offsetWidth}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    return () => observer.disconnect();
  }, [active, count]);
  return ref;
}

/** A barra única das fichas próprias: voltar, lados, modo da rolagem e as ferramentas. */
export function SheetBar<Side extends string>({
  back,
  sides,
  side,
  onSide,
  modes,
  mode,
  onMode,
  children,
}: {
  back: ReactNode;
  sides: readonly (readonly [Side, string])[];
  side: Side;
  /** `direction`: 1 quando o lado novo fica à direita do atual. */
  onSide: (side: Side, direction: 1 | -1) => void;
  modes: readonly (readonly [RollMode, string])[];
  /** Sem rolagem nesta tela, o modo não aparece. */
  mode: RollMode | undefined;
  onMode: (mode: RollMode) => void;
  children: ReactNode;
}) {
  const tabs = useSlide(side, sides.length);
  const modeRef = useSlide(mode ?? '', modes.length);
  const at = sides.findIndex(([id]) => id === side);
  const choose = (index: number) => {
    const next = sides[index];
    if (next && index !== at) onSide(next[0], index > at ? 1 : -1);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = (at + step + sides.length) % sides.length;
    choose(index);
    tabs.current?.querySelectorAll<HTMLElement>('[role=tab]')[index]?.focus();
  };
  return (
    <div className="fb">
      {back}
      <div
        ref={tabs}
        role="tablist"
        aria-label="Lados da ficha"
        className="fb-seg fb-lados"
        onKeyDown={onKeyDown}
      >
        {sides.map(([id, label], index) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={side === id}
            tabIndex={side === id ? 0 : -1}
            onClick={() => choose(index)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode && (
        <div
          ref={modeRef}
          role="group"
          aria-label="Próximo teste ou ataque"
          title="Vale para o próximo teste ou ataque"
          className="fb-seg fb-modo"
        >
          {modes.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => onMode(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="fb-ferramentas">{children}</div>
    </div>
  );
}
