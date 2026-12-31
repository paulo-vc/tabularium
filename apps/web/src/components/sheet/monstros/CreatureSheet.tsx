import type { Creature } from '@tabula/domain';
import { CameraIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, type Ref } from 'react';
import { usePortraitUrl } from '@/components/bestiary/CreaturePortrait';
import { Glyph } from './parts';
import { glyphOfTrade, splitPerson } from './person';
import { PersonSheet } from './PersonSheet';
import type { MonsterSystem } from './system';

export const glyphOf = (system: MonsterSystem, creature: Creature) =>
  (system.people && glyphOfTrade(system.people, creature)) ??
  system.glyphOf?.(creature) ??
  system.kinds.find(([kind]) => kind === system.kindOf(creature))?.[1] ??
  'hidra';

/** A ficha da criatura como no livro. Com `onPhoto`, a foto se troca ali mesmo. */
export function CreatureSheet({
  system,
  campaignId,
  creature,
  file,
  onPhoto,
  ref,
}: {
  system: MonsterSystem;
  campaignId: string;
  creature: Creature;
  /** Uma foto escolhida que ainda não foi guardada. */
  file?: File | undefined;
  onPhoto?: ((file: File | undefined) => void) | undefined;
  ref?: Ref<HTMLElement>;
}) {
  // Onde a área já é de NPCs, a ficha do jogo cuida de tudo.
  const { person, rest } = system.people ? splitPerson(creature) : { person: null, rest: creature };
  const { subtitle, tags } = system.heading(rest);
  const saved = usePortraitUrl(campaignId, creature.portrait);
  const url = useFileUrl(file) ?? saved;
  const picker = usePhotoPicker(onPhoto);
  const photo = url && <img src={url} alt={onPhoto ? '' : `Retrato de ${creature.name}`} />;
  return (
    <article ref={ref} className="sb" aria-label={`Ficha de ${creature.name}`}>
      {picker.input}
      {onPhoto ? (
        <button
          type="button"
          className={photo ? 'foto' : 'em'}
          aria-label={photo ? 'Trocar a foto' : 'Pôr foto'}
          onClick={picker.open}
        >
          {photo || (
            <>
              <Glyph name={glyphOf(system, creature)} size={92} />
              <span data-fora>
                <CameraIcon size={16} /> Pôr foto
              </span>
            </>
          )}
        </button>
      ) : (
        <span className={photo ? 'foto' : 'em'}>
          {photo || <Glyph name={glyphOf(system, creature)} size={92} />}
        </span>
      )}
      <h2 className="fd text-[1.65rem] leading-tight">{creature.name}</h2>
      <p className="fc ac text-[1.02rem]">{subtitle}</p>
      <p className="mt-1.5">
        {[...(person ? [person.trade] : []), ...tags].map((tag) => (
          <span key={tag} className="tq">
            {tag}
          </span>
        ))}
      </p>
      <system.Sheet creature={rest} />
      {person && <PersonSheet person={person} />}
    </article>
  );
}

export function useFileUrl(file: File | undefined) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file]);
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);
  return url;
}
export function usePhotoPicker(onPhoto: ((file: File | undefined) => void) | undefined) {
  const input = useRef<HTMLInputElement>(null);
  return {
    open: () => input.current?.click(),
    input: onPhoto && (
      <input
        ref={input}
        hidden
        type="file"
        accept="image/*"
        aria-label="Escolher a foto"
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          if (file) onPhoto(file);
          event.target.value = '';
        }}
      />
    ),
  };
}

/** A capa do monstro na galeria. */
export function Cover({
  system,
  campaignId,
  creature,
  onOpen,
}: {
  system: MonsterSystem;
  campaignId: string;
  creature: Creature;
  onOpen: () => void;
}) {
  const url = usePortraitUrl(campaignId, creature.portrait);
  return (
    <button type="button" className="cap" aria-label={`Abrir ${creature.name}`} onClick={onOpen}>
      {url ? <img src={url} alt="" /> : <Glyph name={glyphOf(system, creature)} size={92} />}
      <span className="nv">{system.badge(system.levelOf(creature))}</span>
    </button>
  );
}
