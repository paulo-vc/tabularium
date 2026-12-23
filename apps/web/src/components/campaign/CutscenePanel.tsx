import { IMAGE_GROUPS, type ImageGroup, type StoredImage } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  EyeIcon,
  EyeOffIcon,
  ImageIcon,
  ImagePlusIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import type { ImageDetails } from '@/app/gallery';
import { ImageGallery } from '@/components/campaign/ImageGallery';
import { useLiveSession } from '@/components/live/use-live-session';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Choice } from '@/components/ui/choice';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const ACCEPT = 'image/png,image/jpeg,image/webp';

const IMAGE_KINDS: { value: ImageGroup | ''; label: string }[] = [
  { value: 'npc', label: 'NPC' },
  { value: 'lugar', label: 'Lugar' },
  { value: 'mapa', label: 'Mapa' },
  { value: '', label: 'Outra' },
];

/** Nome do arquivo sem a extensão, como sugestão de título. */
const baseName = (name: string) => name.replace(/\.[^.]+$/, '').slice(0, 100);

/** Nome, legenda e tipo da imagem: ao adicionar um arquivo ou mudar uma da galeria. */
function ImageDialog({
  file,
  image,
  onClose,
  onSave,
}: {
  file?: File;
  image?: StoredImage;
  onClose: () => void;
  onSave: (input: ImageDetails) => Promise<boolean>;
}) {
  const base = useId();
  const [title, setTitle] = useState(image?.title ?? baseName(file?.name ?? ''));
  const [caption, setCaption] = useState(image?.caption ?? '');
  const [group, setGroup] = useState<ImageGroup | undefined>(image?.group);
  const [busy, setBusy] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file]);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (await onSave({ title, caption, group })) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{image ? 'Editar imagem' : 'Adicionar imagem'}</DialogTitle>
            <DialogDescription>
              {image
                ? 'Quem já a recebeu vê a mudança quando você a mostrar de novo.'
                : 'Os jogadores só a recebem quando você a mostra, e podem rever depois.'}
            </DialogDescription>
          </DialogHeader>
          {preview && (
            <img src={preview} alt="" className="max-h-56 w-full rounded-md object-contain" />
          )}
          <div className="space-y-1.5">
            <Label htmlFor={`${base}-titulo`}>Nome</Label>
            <Input
              id={`${base}-titulo`}
              value={title}
              maxLength={100}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Tipo</legend>
            <div className="grid grid-cols-2 gap-2">
              {IMAGE_KINDS.map(({ value, label }) => (
                <Choice
                  key={value}
                  name={`${base}-tipo`}
                  value={value}
                  checked={(group ?? '') === value}
                  onChoose={() => setGroup(IMAGE_GROUPS.find((id) => id === value))}
                >
                  {label}
                </Choice>
              ))}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor={`${base}-legenda`}>Legenda (opcional)</Label>
            <Textarea
              id={`${base}-legenda`}
              value={caption}
              rows={3}
              maxLength={500}
              onChange={(event) => setCaption(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!title.trim() || busy}>
              {image ? 'Salvar' : 'Adicionar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Cutscene, do lado do Mestre: a galeria de imagens da campanha e o botão de mostrar à mesa
 * (em tela cheia, para todos os jogadores da sessão).
 */
export function CutscenePanel({ campaignId }: { campaignId: string }) {
  const { gallery, session } = useServices();
  const live = useLiveSession();
  const images = useLiveQuery(() => gallery.list(campaignId), [gallery, campaignId]);
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<StoredImage | null>(null);
  const [removing, setRemoving] = useState<StoredImage | null>(null);
  const inSession = live.kind === 'mestre' && live.campaignId === campaignId;
  const showing = inSession ? live.cutscene : null;

  const edit = async (image: StoredImage, input: ImageDetails) => {
    const result = await gallery.edit(campaignId, image.id, input);
    if (!result.ok) toast.error('Não foi possível salvar', { description: result.error.message });
    return result.ok;
  };
  const add = async (input: ImageDetails) => {
    if (!file) return false;
    const result = await gallery.add(campaignId, file, input);
    if (!result.ok)
      toast.error('Não foi possível adicionar', { description: result.error.message });
    return result.ok;
  };
  const show = async (image: StoredImage) => {
    const result = await session.showCutscene(campaignId, image.id);
    if (!result.ok) toast.error('Não foi possível mostrar', { description: result.error.message });
  };

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <ImageIcon className="size-4" />
          <h2>Imagens</h2>
          <Button size="sm" className="ml-auto" onClick={() => fileInput.current?.click()}>
            <ImagePlusIcon /> Adicionar imagem
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            className="hidden"
            aria-label="Escolher imagem"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              event.target.value = '';
            }}
          />
        </CardTitle>
        <CardDescription>
          Mostre em tela cheia para a mesa{inSession ? '' : ', com a sessão aberta'}. Os jogadores
          guardam as que viram.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {showing && (
          <div
            role="status"
            className="border-primary bg-primary/10 flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm"
          >
            <EyeIcon className="size-4" />
            Mostrando à mesa: <strong>{showing.title || 'imagem sem nome'}</strong>
            <Button
              size="sm"
              variant="outline"
              className="ml-auto"
              onClick={() => session.hideCutscene(campaignId)}
            >
              <EyeOffIcon /> Parar de mostrar
            </Button>
          </div>
        )}
        {images?.length === 0 && (
          <p className="text-muted-foreground text-sm">Nenhuma imagem na galeria ainda.</p>
        )}
        <ImageGallery
          campaignId={campaignId}
          images={images ?? []}
          actions={(image) => (
            <div className="flex flex-wrap gap-1">
              <Button
                size="sm"
                variant={showing?.hash === image.hash ? 'default' : 'outline'}
                className="flex-1 max-sm:basis-full"
                disabled={!inSession}
                title={inSession ? undefined : 'Abra a sessão para mostrar à mesa'}
                aria-label={`Mostrar ${image.title} à mesa`}
                onClick={() => void show(image)}
              >
                <EyeIcon /> Mostrar
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Editar ${image.title}`}
                onClick={() => setEditing(image)}
              >
                <PencilIcon />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Apagar ${image.title}`}
                onClick={() => setRemoving(image)}
              >
                <Trash2Icon />
              </Button>
            </div>
          )}
        />
      </CardContent>

      {file && <ImageDialog file={file} onClose={() => setFile(null)} onSave={add} />}
      {editing && (
        <ImageDialog
          key={editing.id}
          image={editing}
          onClose={() => setEditing(null)}
          onSave={(input) => edit(editing, input)}
        />
      )}
      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar "{removing?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              A imagem sai da galeria deste aparelho. Quem já a recebeu continua com a cópia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (removing) void gallery.delete(campaignId, removing.id);
                setRemoving(null);
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
