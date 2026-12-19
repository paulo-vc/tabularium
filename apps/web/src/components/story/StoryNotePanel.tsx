import {
  linkStoryMention,
  storyCitations,
  storyHeadings,
  storyMentions,
  type StoryNote,
  type StoryPassage,
} from '@tabula/domain';
import { Link2Icon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';

/**
 * Ao lado da nota: o sumário dela, quem a cita e quem só escreve o nome dela, sem ligar. Some
 * inteiro quando não há nada disso.
 */
export function StoryNotePanel({
  campaignId,
  note,
  body,
  notes,
  onOpen,
  onHeading,
}: {
  campaignId: string;
  note: StoryNote;
  /** O texto como está sendo escrito agora. */
  body: string;
  notes: readonly StoryNote[];
  onOpen: (noteId: string) => void;
  onHeading: (line: number) => void;
}) {
  const { story } = useServices();
  const headings = useMemo(() => storyHeadings(body), [body]);
  const citations = useMemo(() => storyCitations(notes, note), [notes, note]);
  const mentions = useMemo(() => storyMentions(notes, note), [notes, note]);
  // Um título só não precisa de sumário.
  const outlined = headings.length > 1;
  if (!outlined && citations.length === 0 && mentions.length === 0) return null;

  return (
    <aside
      aria-label="Sobre a nota"
      className="space-y-5 border-t pt-4 @3xl:w-52 @3xl:shrink-0 @3xl:border-t-0 @3xl:border-l @3xl:pt-0 @3xl:pl-5"
    >
      {outlined && (
        <Section title="Sumário">
          <ul>
            {headings.map((heading) => (
              <li key={heading.line}>
                <button
                  type="button"
                  className="hover:bg-accent text-muted-foreground hover:text-foreground w-full rounded-sm py-1 pr-2 text-left text-sm wrap-anywhere pointer-coarse:py-2"
                  style={{ paddingLeft: `${0.5 + (heading.level - 1) * 0.75}rem` }}
                  onClick={() => onHeading(heading.line)}
                >
                  {heading.text}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {citations.length > 0 && (
        <Section title="Citada em">
          <ul className="space-y-1">
            {citations.map((passage) => (
              <li key={passage.note.id}>
                <Passage passage={passage} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {mentions.length > 0 && (
        <Section title="Mencionada sem ligação">
          <ul className="space-y-1">
            {mentions.map((passage) => (
              <li key={passage.note.id} className="flex items-start gap-1">
                <Passage passage={passage} onOpen={onOpen} />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="text-muted-foreground shrink-0"
                  aria-label={`Ligar em ${passage.note.title}`}
                  title="Ligar a esta nota"
                  onClick={() =>
                    void story.update(campaignId, passage.note.id, {
                      body: linkStoryMention(passage.note.body, note.title),
                    })
                  }
                >
                  <Link2Icon />
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </aside>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="space-y-1.5">
      <h3 className="text-muted-foreground px-2 text-xs font-medium tracking-wide uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Passage({
  passage: { note, excerpt },
  onOpen,
}: {
  passage: StoryPassage;
  onOpen: (noteId: string) => void;
}) {
  return (
    <button
      type="button"
      className="hover:bg-accent min-w-0 flex-1 rounded-sm px-2 py-1 text-left"
      onClick={() => onOpen(note.id)}
    >
      <span className="block text-sm font-medium wrap-anywhere">{note.title}</span>
      <span className="text-muted-foreground line-clamp-3 text-xs wrap-anywhere">{excerpt}</span>
    </button>
  );
}
