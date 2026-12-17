import { cn } from '@/lib/utils';

const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  const letters = words[1] ? [...(words[0] ?? '')][0] + ([...words[1]][0] ?? '') : name.trim();
  return [...letters].slice(0, 2).join('').toUpperCase();
};

/** As iniciais da pessoa num quadrado, no lugar da foto. */
export function Initials({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'bg-foreground/7 text-muted-foreground font-heading grid size-10 shrink-0 place-items-center text-base font-semibold lg:size-11',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/** Iniciais, nome e uma linha embaixo. `online`: um ponto verde ou apagado antes dela. */
export function FriendPerson({
  name,
  detail,
  online,
}: {
  name: string;
  detail: string | undefined;
  online?: boolean;
}) {
  return (
    <>
      <Initials name={name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-base leading-tight font-semibold">{name}</p>
        {detail && (
          <p className="text-muted-foreground mt-0.5 flex items-center gap-2 text-[0.8125rem]">
            {online !== undefined && (
              <span
                aria-hidden
                className={cn(
                  'size-2 shrink-0 rounded-full',
                  online ? 'bg-(--sucesso)' : 'bg-(--traco)',
                )}
              />
            )}
            <span className="truncate">{detail}</span>
          </p>
        )}
      </div>
    </>
  );
}
