import type { SheetValues } from '@tabula/domain';
import { useEffect, useRef, useState } from 'react';
import { useDraft } from '../use-draft';
import { Dots, Shield } from './parts';
import { currentOf, levelOf, numberOf, textOf, type Changes } from './rules';

const REWARDS = [
  [
    'Combate',
    [
      [40, 'Trivial'],
      [60, 'Baixo'],
      [80, 'Moderado'],
      [120, 'Severo'],
      [160, 'Extremo'],
    ],
  ],
  [
    'Conquista',
    [
      [10, 'Pequena'],
      [30, 'Média'],
      [80, 'Grande'],
    ],
  ],
  [
    'Ajuste',
    [
      [-10, ''],
      [10, ''],
      [100, ''],
    ],
  ],
] as const;

function Experience({
  values,
  apply,
  onLevelUp,
}: {
  values: SheetValues;
  apply: (changes: Changes) => void;
  onLevelUp: () => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const xp = numberOf(values, 'px');
  const level = levelOf(values);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return (
    <div className="xpb" ref={box}>
      <div className="xl">
        <span>
          <b>{xp}</b> de 1000 XP
        </span>
        <button
          type="button"
          className="lnk"
          aria-expanded={open}
          onClick={() => setOpen((now) => !now)}
        >
          Ganhar XP
        </button>
      </div>
      <div className="xt">
        <i style={{ width: `${Math.min(100, xp / 10)}%` }} />
      </div>
      {xp >= 1000 && level < 20 ? (
        <button type="button" className="btn main" onClick={onLevelUp}>
          Subir para o nível {level + 1}
        </button>
      ) : (
        <small>
          {level < 20 ? `Faltam ${1000 - xp} para o nível ${level + 1}` : 'Nível máximo'}
        </small>
      )}
      {open && (
        <div className="xg">
          {REWARDS.map(([title, list]) => (
            <section key={title}>
              <p>{title}</p>
              <div>
                {list.map(([amount, name]) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => apply({ px: Math.max(0, Math.min(9999, xp + amount)) })}
                  >
                    {name} {amount > 0 ? `+${amount}` : `−${-amount}`}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

/** O topo da página: quem é, pontos heroicos, experiência e o nível. */
export function Header({
  values,
  name,
  onRename,
  apply,
  onLevelUp,
}: {
  values: SheetValues;
  name: string;
  onRename?: ((next: string) => void) | undefined;
  apply: (changes: Changes) => void;
  onLevelUp: () => void;
}) {
  const draft = useDraft(name, (next) => next.trim() && onRename?.(next), 400);
  const parts = ['ancestralidade', 'heranca', 'formacao', 'classe']
    .map((id) => textOf(values, id))
    .filter(Boolean);
  return (
    <header className="who">
      <div className="nome">
        <h1>
          <input
            aria-label="Nome do personagem"
            maxLength={200}
            readOnly={!onRename}
            value={draft.draft}
            onBlur={draft.blur}
            onChange={(event) => draft.change(event.target.value)}
          />
        </h1>
        <p>{parts.join(' · ') || 'Um personagem novo'}</p>
      </div>
      <div className="hero">
        <span>Pontos heroicos</span>
        <Dots
          label="Pontos heroicos"
          value={currentOf(values, 'heroismo')}
          max={3}
          onChange={(current) => apply({ heroismo: { current } })}
        />
      </div>
      <Experience values={values} apply={apply} onLevelUp={onLevelUp} />
      <div className="lvl">
        <Shield solid />
        <div>
          <small>Nível</small>
          <span className="num">{levelOf(values)}</span>
        </div>
      </div>
    </header>
  );
}
