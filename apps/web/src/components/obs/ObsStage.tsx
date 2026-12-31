import type { ObsScene } from '@/lib/obs';
import { cn } from '@/lib/utils';

/** Larguras em `cqw`: o desenho é o mesmo na prévia e em qualquer tamanho da janela. */
const CARD_WIDTH = 12.5;
const GROUP_WIDTH = 70;

/**
 * O que a janela do OBS mostra. O fundo é uma cor lisa e nada é transparente nem tem sombra:
 * meio-tom com o fundo deixaria uma borda colorida depois do Chroma Key.
 */
export function ObsStage({ scene, className }: { scene: ObsScene; className?: string }) {
  const { group, turns, roll } = scene;
  const width = Math.min(CARD_WIDTH, GROUP_WIDTH / Math.max(1, group.length) - 1.2);
  return (
    <div
      className={cn('@container relative overflow-hidden text-[#ece8e1]', className)}
      style={{ backgroundColor: scene.background }}
    >
      {group.length > 0 && (
        <ul
          aria-label="Grupo"
          className="absolute bottom-[2.2cqw] left-[2.2cqw] flex items-end gap-[1.2cqw]"
        >
          {group.map(({ id, name, portrait, life }) => (
            <li
              key={id}
              className="overflow-hidden rounded-[0.4cqw] bg-[#121110]"
              style={{ width: `${width}cqw` }}
            >
              {portrait ? (
                <img
                  src={portrait}
                  alt=""
                  className="aspect-[1.1] w-full object-cover object-top"
                />
              ) : (
                <span
                  aria-hidden
                  className="font-heading grid aspect-[1.1] w-full place-items-center bg-[#2b2825] text-[4cqw] font-bold"
                >
                  {name.trim().charAt(0).toUpperCase()}
                </span>
              )}
              <div className="space-y-[0.5cqw] p-[0.8cqw]">
                <p className="truncate text-[1.5cqw] leading-tight font-medium">{name}</p>
                {life !== undefined && (
                  <div
                    role="meter"
                    aria-label={`Vida de ${name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(life * 100)}
                    className="h-[0.7cqw] overflow-hidden rounded-[0.2cqw] bg-[#45403b]"
                  >
                    <div className="h-full bg-[#ece8e1]" style={{ width: `${life * 100}%` }} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {turns.length > 0 && (
        <ol
          aria-label="Ordem do combate"
          className="absolute top-[2.2cqw] right-[2.2cqw] w-[20cqw] space-y-[0.2cqw] rounded-[0.4cqw] bg-[#121110] p-[0.8cqw] text-[1.5cqw]"
        >
          {turns.map((turn) => (
            <li
              key={turn.id}
              aria-current={turn.active || undefined}
              className={cn(
                'flex justify-between gap-[1cqw] rounded-[0.3cqw] px-[0.7cqw] py-[0.4cqw] leading-tight',
                turn.active && 'bg-[#ece8e1] font-semibold text-[#121110]',
              )}
            >
              <span className="min-w-0 truncate">{turn.name}</span>
              <span className="font-mono">
                {turn.card ? `${turn.card}\uFE0E` : turn.initiative}
              </span>
            </li>
          ))}
        </ol>
      )}
      {roll && (
        <div
          role="group"
          aria-label="Última rolagem"
          className="absolute right-[2.2cqw] bottom-[2.2cqw] max-w-[24cqw] min-w-[12cqw] rounded-[0.4cqw] bg-[#121110] px-[1.4cqw] py-[1cqw] text-right"
        >
          <p className="truncate text-[1.5cqw] leading-tight">{roll.title}</p>
          <p className="font-mono text-[4.6cqw] leading-tight font-semibold">{roll.total}</p>
          <p className="truncate font-mono text-[1.3cqw] leading-tight text-[#a8a29a]">
            {roll.expression}
          </p>
        </div>
      )}
    </div>
  );
}
