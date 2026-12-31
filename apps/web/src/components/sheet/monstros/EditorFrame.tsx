import type { Creature } from '@tabula/domain';
import { ChevronLeftIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CreatureSheet } from './CreatureSheet';
import { copyImage, copyText, saveCreatures, saveImage } from './files';
import { Glyph } from './parts';
import { joinPerson, splitPerson } from './person';
import { PersonEditor } from './PersonParts';
import type { MonsterSystem, Version } from './system';
import { useCreatureDraft } from './use-creature-draft';

/** Um monstro da campanha aberto: os campos do jogo dele e a ficha ao lado. Grava sozinho. */
export function EditorFrame({
  system,
  campaignId,
  creature: start,
  onUndo,
  onBack,
  onEncounter,
  onFight,
  onCopy,
  onRemove,
}: {
  system: MonsterSystem;
  campaignId: string;
  creature: Creature;
  /** Liga o Desfazer do cabeçalho a este editor. */
  onUndo: (undo: (() => void) | undefined) => void;
  onBack: () => void;
  onEncounter: () => void;
  /** Põe na iniciativa. Só com a sessão aberta. */
  onFight?: ((creature: Creature) => void) | undefined;
  onCopy: (creature: Creature, version: Version) => void;
  onRemove: () => void;
}) {
  const draft = useCreatureDraft(campaignId, start, system.template);
  const { creature, undo } = draft;
  const { people } = system;
  const { person, rest } = people ? splitPerson(creature) : { person: null, rest: creature };
  // No celular cabe um de cada vez: a ficha ou os campos.
  const [writing, setWriting] = useState(false);
  const sheet = useRef<HTMLElement>(null);
  const undoNow = useRef(undo);
  useEffect(() => {
    undoNow.current = undo;
  });
  const canUndo = undo !== undefined;
  useEffect(() => {
    onUndo(canUndo ? () => undoNow.current?.() : undefined);
    return () => onUndo(undefined);
  }, [canUndo, onUndo]);

  const attempt = async (run: (element: HTMLElement) => Promise<unknown>, done?: string) => {
    if (!sheet.current) return;
    try {
      await run(sheet.current);
      if (done) toast.success(done);
    } catch {
      toast.error('Este navegador não deixou');
    }
  };
  const copyOf = (version: Version) => void draft.save().then(() => onCopy(creature, version));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button type="button" className="ib" aria-label="Voltar para a galeria" onClick={onBack}>
          <ChevronLeftIcon size={20} />
        </button>
        <h1 className="fc mr-auto min-w-0 truncate text-[1.25rem] max-sm:basis-3/4">
          {creature.name}
        </h1>
        <button type="button" className="b p lg:hidden!" onClick={() => setWriting(!writing)}>
          {writing ? 'Ver a ficha' : 'Editar'}
        </button>
        <button type="button" className="b" onClick={() => void draft.save().then(onEncounter)}>
          <Glyph name="espadas" size={18} /> Ao encontro
        </button>
        {onFight && (
          <button
            type="button"
            className="b"
            onClick={() => void draft.save().then(() => onFight(creature))}
          >
            <Glyph name="espadas" size={18} /> Pôr no combate
          </button>
        )}
        <button
          type="button"
          className={cn('b', writing && 'max-lg:hidden!')}
          onClick={() => void attempt((one) => saveImage(one, creature.name))}
        >
          Salvar imagem
        </button>
      </div>
      {draft.error && (
        <p role="alert" className="pan mb-4">
          Ainda não gravado: {draft.error}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className={cn('grid gap-5', !writing && 'max-lg:hidden')}>
          <system.Editor
            creature={rest}
            onChange={(next, key) => draft.change(joinPerson(next, person), key)}
            say={(text) => toast(text, { description: 'A seta de Desfazer traz os de antes.' })}
            extra={
              system.adjust && (
                <>
                  <button type="button" className="b s" onClick={() => copyOf('elite')}>
                    Cópia de elite
                  </button>
                  <button type="button" className="b s" onClick={() => copyOf('fraco')}>
                    Cópia fraca
                  </button>
                </>
              )
            }
          />
          {people && (
            <PersonEditor
              people={people}
              person={person}
              onChange={(next, key) => draft.change(joinPerson(rest, next), key)}
            />
          )}
        </div>
        <div className={cn('grid gap-3 lg:sticky lg:top-[64px]', writing && 'max-lg:hidden')}>
          <CreatureSheet
            ref={sheet}
            system={system}
            campaignId={campaignId}
            creature={creature}
            onPhoto={draft.setPortrait}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="b s"
              onClick={() => void attempt(copyImage, 'Imagem copiada')}
            >
              Copiar imagem
            </button>
            <button
              type="button"
              className="b s"
              onClick={() => void attempt(copyText, 'Texto copiado')}
            >
              Copiar texto
            </button>
            <button
              type="button"
              className="b s"
              onClick={() => saveCreatures(system.id, [creature])}
            >
              Salvar arquivo
            </button>
            {creature.portrait && (
              <button type="button" className="b s" onClick={() => draft.setPortrait(undefined)}>
                Tirar a foto
              </button>
            )}
            <button type="button" className="b s" onClick={onRemove}>
              Apagar
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
