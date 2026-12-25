import { ABILITY_TYPES, type Combatant, type Creature, type CreatureAttack } from '@tabula/domain';
import { DicesIcon, HeartIcon, MinusIcon, PlusIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { CodexText } from '@/components/codex/CodexText';
import { cn } from '@/lib/utils';
import { ABILITY_LABELS, abilityType } from './ability-types';

/** A criatura no combate: o que ela já gastou e como mudar. */
export interface CombatCounts extends Pick<Combatant, 'spentResources' | 'spentUses'> {
  /** O PV dela, com dano e cura. */
  hp?: ReactNode;
  /** `amount` positivo gasta; negativo devolve. */
  onSpend: (
    kind: 'spentResources' | 'spentUses',
    item: { id: string; max: number },
    amount: number,
  ) => void;
}

/**
 * Bloco de estatísticas de uma criatura: PV, iniciativa, características, recursos e
 * habilidades por tipo. Com `onRoll`, os ataques rolam (acerto e dano) pelo próprio bloco; com
 * `combat`, os recursos e os usos se gastam ali.
 */
export function CreatureCard({
  creature,
  onRoll,
  combat,
  portrait,
  header = true,
  className,
}: {
  creature: Creature;
  onRoll?:
    ((attack: CreatureAttack, kind: 'acerto' | 'dano', expression: string) => void) | undefined;
  combat?: CombatCounts | undefined;
  /** O retrato, ao lado das características. */
  portrait?: ReactNode;
  /** Nome e tipo no topo; sem eles, quando a lista em volta já os mostra. */
  header?: boolean;
  className?: string | undefined;
}) {
  const stats = creature.stats.filter((stat) => stat.value.trim());
  const resources = creature.resources ?? [];
  const showHp = !combat?.hp;
  const facts = (
    <div className="min-w-0 space-y-3">
      {header && (
        <div>
          <p className="font-heading text-xl tracking-wide uppercase">{creature.name}</p>
          {creature.kind && <p className="text-muted-foreground text-sm italic">{creature.kind}</p>}
        </div>
      )}
      {(showHp || creature.initiative || (!combat && resources.length > 0)) && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {showHp && (
            <div className="flex items-center gap-1.5">
              <HeartIcon className="text-destructive size-3.5" aria-hidden />
              <dt className="text-muted-foreground">PV</dt>
              <dd className="tabular-nums font-medium">{creature.hp}</dd>
            </div>
          )}
          {creature.initiative && (
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">Iniciativa</dt>
              <dd className="tabular-nums font-medium">{creature.initiative}</dd>
            </div>
          )}
          {!combat &&
            resources.map((resource) => (
              <div key={resource.id} className="flex gap-1.5">
                <dt className="text-muted-foreground">{resource.name}</dt>
                <dd className="tabular-nums font-medium">{resource.max}</dd>
              </div>
            ))}
        </dl>
      )}
      {stats.length > 0 && (
        <dl
          className={cn(
            'grid gap-1.5 text-sm',
            portrait
              ? 'grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]'
              : 'grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))]',
          )}
        >
          {stats.map((stat, index) => (
            <div key={index} className="bg-muted/50 rounded-md px-2 py-1">
              <dt className="text-muted-foreground text-xs">{stat.label}</dt>
              <dd className="font-medium wrap-anywhere">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
  return (
    <div className={cn('space-y-3', className)}>
      {portrait ? (
        <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          {portrait}
          {facts}
        </div>
      ) : (
        facts
      )}
      {combat && (combat.hp || resources.length > 0) && (
        <ul aria-label="Recursos" className="space-y-1">
          {combat.hp && (
            <li className="flex min-h-9 items-center gap-2 text-sm">
              <span className="min-w-0 flex-1">PV</span>
              {combat.hp}
            </li>
          )}
          {resources.map((resource) => {
            const left = Math.max(0, resource.max - (combat.spentResources?.[resource.id] ?? 0));
            return (
              <li key={resource.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 wrap-anywhere">{resource.name}</span>
                <Counter
                  name={resource.name}
                  canTake={left > 0}
                  canGive={left < resource.max}
                  onTake={() => combat.onSpend('spentResources', resource, 1)}
                  onGive={() => combat.onSpend('spentResources', resource, -1)}
                >
                  <span className="font-semibold tabular-nums">
                    {left}
                    <span className="text-muted-foreground font-normal">/{resource.max}</span>
                  </span>
                </Counter>
              </li>
            );
          })}
        </ul>
      )}
      {ABILITY_TYPES.map((type) => {
        const abilities = creature.attacks.filter((ability) => abilityType(ability) === type);
        if (abilities.length === 0) return null;
        const { many } = ABILITY_LABELS[type];
        return (
          <section key={type} className="space-y-1.5" aria-label={many}>
            <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              {many}
            </h3>
            <ul className="space-y-1.5">
              {abilities.map((ability) => (
                <Ability key={ability.id} ability={ability} onRoll={onRoll} combat={combat} />
              ))}
            </ul>
          </section>
        );
      })}
      {creature.text?.trim() && <CodexText text={creature.text} />}
    </div>
  );
}

/** Tirar e pôr 1, com o número no meio. */
export function Counter({
  name,
  canTake,
  canGive,
  onTake,
  onGive,
  children,
}: {
  name: string;
  canTake: boolean;
  canGive: boolean;
  onTake: () => void;
  onGive: () => void;
  children: ReactNode;
}) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={`Tirar 1 de ${name}`}
        disabled={!canTake}
        onClick={onTake}
      >
        <MinusIcon />
      </Button>
      <span className="min-w-20 text-center">{children}</span>
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={`Pôr 1 em ${name}`}
        disabled={!canGive}
        onClick={onGive}
      >
        <PlusIcon />
      </Button>
    </span>
  );
}

function Ability({
  ability,
  onRoll,
  combat,
}: {
  ability: CreatureAttack;
  onRoll:
    ((attack: CreatureAttack, kind: 'acerto' | 'dano', expression: string) => void) | undefined;
  combat: CombatCounts | undefined;
}) {
  const { name, notes, roll, damage, uses } = ability;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border px-2.5 py-1.5 text-sm">
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium wrap-anywhere">{name}</p>
        {notes && (
          <p className="text-muted-foreground text-xs whitespace-pre-wrap wrap-anywhere">{notes}</p>
        )}
      </div>
      {(uses || roll || damage) && (
        <div
          className={cn(
            'ml-auto flex flex-wrap items-center justify-end gap-y-1',
            onRoll ? 'gap-x-1' : 'gap-x-3',
          )}
        >
          {uses &&
            (combat ? (
              <Uses
                name={name}
                uses={uses}
                left={Math.max(0, uses - (combat.spentUses?.[ability.id] ?? 0))}
                onSpend={(amount) =>
                  combat.onSpend('spentUses', { id: ability.id, max: uses }, amount)
                }
              />
            ) : (
              <span className="text-muted-foreground text-xs">
                {uses === 1 ? '1 uso' : `${uses} usos`}
              </span>
            ))}
          {roll &&
            (onRoll ? (
              <Button
                size="sm"
                variant="outline"
                className="h-7 font-mono"
                aria-label={`Rolar o acerto de ${name} (${roll})`}
                onClick={() => onRoll(ability, 'acerto', roll)}
              >
                <DicesIcon /> {roll}
              </Button>
            ) : (
              <span className="font-mono text-xs">{roll}</span>
            ))}
          {damage &&
            (onRoll ? (
              <Button
                size="sm"
                variant="outline"
                className="h-7 font-mono"
                aria-label={`Rolar o dano de ${name} (${damage})`}
                onClick={() => onRoll(ability, 'dano', damage)}
              >
                Dano {damage}
              </Button>
            ) : (
              <span className="font-mono text-xs">dano {damage}</span>
            ))}
        </div>
      )}
    </li>
  );
}

/** Uma bolinha por uso: tocar numa cheia gasta, numa vazia devolve. */
function Uses({
  name,
  uses,
  left,
  onSpend,
}: {
  name: string;
  uses: number;
  left: number;
  onSpend: (amount: number) => void;
}) {
  return (
    <span
      role="group"
      aria-label={`Usos de ${name}: ${left} de ${uses}`}
      className="flex flex-wrap"
    >
      {Array.from({ length: uses }, (_, index) => {
        const full = index < left;
        return (
          <button
            key={index}
            type="button"
            aria-label={full ? `Gastar um uso de ${name}` : `Devolver um uso de ${name}`}
            className="hover:bg-muted focus-visible:ring-ring grid size-7 place-items-center rounded-full outline-none focus-visible:ring-2"
            onClick={() => onSpend(full ? 1 : -1)}
          >
            <span
              className={cn(
                'size-3.5 rounded-full border-2',
                full ? 'border-primary bg-primary' : 'border-muted-foreground/60',
              )}
            />
          </button>
        );
      })}
    </span>
  );
}
