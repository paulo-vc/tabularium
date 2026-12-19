import { MURAL_TEXT_LIMIT, type MuralCard } from '@tabula/domain';
import { PinOffIcon } from 'lucide-react';
import { useState } from 'react';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAutosave } from '@/components/use-autosave';
import { MuralImage } from './MuralImage';

interface CardViewProps {
  campaignId: string;
  card: MuralCard;
  /** Só quem colocou o cartão e o Mestre escrevem nele. */
  editable: boolean;
  /** Recém-criado: começa pelo título. */
  fresh: boolean;
  onRemove: () => void;
}

/** Um cartão do mural aberto: quem pode escreve direto nele; os outros leem. */
export function MuralCardDialog({ onClose, ...props }: CardViewProps & { onClose: () => void }) {
  const { card, editable, fresh } = props;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[85dvh] overflow-y-auto sm:max-w-lg"
        onOpenAutoFocus={(event) => !(editable && fresh) && event.preventDefault()}
      >
        <DialogHeader className={editable ? 'sr-only' : 'pr-6 text-left'}>
          <DialogTitle className="font-heading text-2xl tracking-wide wrap-anywhere uppercase">
            {card.title}
          </DialogTitle>
          <DialogDescription>Colocado por {card.author.name}</DialogDescription>
        </DialogHeader>
        {editable ? (
          <CardEditor key={card.id} {...props} />
        ) : (
          <>
            <CardImage {...props} />
            {card.text && <p className="whitespace-pre-line wrap-anywhere">{card.text}</p>}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const CardImage = ({ campaignId, card }: CardViewProps) =>
  card.image && (
    <MuralImage
      campaignId={campaignId}
      image={card.image}
      className="max-h-[50dvh] w-full rounded-sm object-contain"
    />
  );

function CardEditor(props: CardViewProps) {
  const { campaignId, card, fresh, onRemove } = props;
  const { mural } = useServices();
  const [title, setTitle] = useState(card.title);
  const [text, setText] = useState(card.text);
  const { later, flush } = useAutosave<Pick<MuralCard, 'title' | 'text'>>((changes) =>
    mural.edit(campaignId, card.id, changes),
  );
  return (
    <>
      <Input
        aria-label="Título"
        value={title}
        maxLength={100}
        autoFocus={fresh}
        autoComplete="off"
        className="font-heading h-auto w-[calc(100%-2rem)] border-transparent bg-transparent px-0 py-0.5 text-2xl tracking-wide uppercase md:text-2xl dark:bg-transparent"
        onFocus={(event) => fresh && event.target.select()}
        onChange={(event) => {
          setTitle(event.target.value);
          later({ title: event.target.value });
        }}
        onBlur={() => {
          if (!title.trim()) setTitle(card.title);
          void flush();
        }}
      />
      <CardImage {...props} />
      <Textarea
        aria-label="Texto"
        placeholder="O que a mesa precisa saber?"
        value={text}
        maxLength={MURAL_TEXT_LIMIT}
        className="min-h-32"
        onChange={(event) => {
          setText(event.target.value);
          later({ text: event.target.value });
        }}
        onBlur={() => void flush()}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">Colocado por {card.author.name}</p>
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={onRemove}>
          <PinOffIcon /> Tirar do mural
        </Button>
      </div>
    </>
  );
}
