import { SESSION_NOTE_LIMIT, type Schedule, type SessionDate } from '@tabula/domain';
import { useState, type FormEvent, type ReactElement } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const two = (value: number) => String(value).padStart(2, '0');

/** A hora no formato do campo `datetime-local`, no fuso do aparelho. */
function toInput(at: number): string {
  const d = new Date(at);
  const day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  return `${day}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** Uma semana depois da última marcada ou, na primeira vez, o próximo sábado às 20h. */
function suggestion(schedule: Schedule | undefined): number {
  const last = Math.max(0, ...(schedule?.sessions ?? []).map((session) => session.at));
  const date = new Date(last || Date.now());
  if (last) date.setDate(date.getDate() + 7);
  if (date.getTime() > Date.now()) return date.getTime();
  const next = new Date();
  next.setDate(next.getDate() + ((6 - next.getDay() + 7) % 7 || 7));
  return next.setHours(20, 0, 0, 0);
}

/** Marcar uma sessão ou, com `session`, mudar ou desmarcar uma. */
export function SessionDateDialog({
  campaignId,
  schedule,
  session,
  trigger,
}: {
  campaignId: string;
  schedule: Schedule | undefined;
  session?: SessionDate;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        {open && (
          <SessionDateForm
            campaignId={campaignId}
            schedule={schedule}
            session={session}
            onDone={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SessionDateForm({
  campaignId,
  schedule,
  session,
  onDone,
}: {
  campaignId: string;
  schedule: Schedule | undefined;
  session: SessionDate | undefined;
  onDone: () => void;
}) {
  const service = useServices().schedule;
  const [when, setWhen] = useState(() => toInput(session?.at ?? suggestion(schedule)));
  const [note, setNote] = useState(session?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await service.save(campaignId, {
      ...(session && { id: session.id }),
      at: new Date(when).getTime(),
      note,
    });
    if (result.ok) onDone();
    else setError(result.error.message);
  };
  const remove = async () => {
    if (!session) return;
    await service.remove(campaignId, session.id);
    toast.success('Sessão desmarcada');
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{session ? 'Mudar a sessão' : 'Marcar sessão'}</DialogTitle>
        <DialogDescription>
          {session
            ? 'Se o dia ou a hora mudar, os jogadores respondem de novo.'
            : 'Os jogadores veem o dia e dizem se vão.'}
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-2">
        <Label htmlFor="sessao-quando">Dia e hora</Label>
        <Input
          id="sessao-quando"
          type="datetime-local"
          required
          value={when}
          aria-invalid={error !== null}
          aria-describedby={error ? 'sessao-erro' : undefined}
          onChange={(e) => {
            setWhen(e.target.value);
            setError(null);
          }}
        />
        {error && (
          <p id="sessao-erro" role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="sessao-recado">Recado (opcional)</Label>
        <Input
          id="sessao-recado"
          value={note}
          maxLength={SESSION_NOTE_LIMIT}
          placeholder="Na casa da Bia, tragam dados"
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <DialogFooter>
        {session && (
          <Button type="button" variant="destructive" className="sm:mr-auto" onClick={remove}>
            Desmarcar
          </Button>
        )}
        <Button type="submit" disabled={when === ''}>
          {session ? 'Salvar' : 'Marcar'}
        </Button>
      </DialogFooter>
    </form>
  );
}
