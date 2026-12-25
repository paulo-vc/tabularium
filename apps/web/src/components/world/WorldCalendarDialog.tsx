import { commonShape, lostEvents, WORLD_LIMITS, type WorldCalendar } from '@tabula/domain';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useServices } from '@/app/services-context';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Criar o calendário do mundo ou, com `calendar`, mudar ou apagar o que existe. */
export function WorldCalendarDialog({
  campaignId,
  calendar,
  trigger,
}: {
  campaignId: string;
  calendar: WorldCalendar | undefined;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
      >
        {open && (
          <CalendarForm campaignId={campaignId} calendar={calendar} onDone={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CalendarForm({
  campaignId,
  calendar,
  onDone,
}: {
  campaignId: string;
  calendar: WorldCalendar | undefined;
  onDone: () => void;
}) {
  const { world } = useServices();
  const [own, setOwn] = useState(calendar !== undefined);
  const [weekdays, setWeekdays] = useState(calendar?.weekdays.join(', ') ?? '');
  const [year, setYear] = useState(String(calendar?.today.year ?? new Date().getFullYear()));
  const [months, setMonths] = useState(() =>
    (calendar?.months ?? [{ id: world.newMonthId(), name: '', days: 30 }]).map((month) => ({
      ...month,
      days: String(month.days),
    })),
  );
  const [error, setError] = useState<string | null>(null);

  const typed = months.map((month) => ({ ...month, days: Number(month.days) }));
  const lost = calendar ? lostEvents(calendar, typed) : 0;
  const change = (id: string, part: { name?: string; days?: string }) =>
    setMonths((current) =>
      current.map((month) => (month.id === id ? { ...month, ...part } : month)),
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const shape = own
      ? {
          weekdays: weekdays
            .split(',')
            .map((name) => name.trim())
            .filter(Boolean),
          months: typed,
        }
      : commonShape();
    const result = await world.shape(campaignId, { ...shape, year: Number(year) });
    if (result.ok) onDone();
    else setError(result.error.message);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle>Calendário do mundo</DialogTitle>
      </DialogHeader>
      {!calendar && (
        <div
          role="radiogroup"
          aria-label="Tipo de calendário"
          className="grid gap-2 sm:grid-cols-2"
        >
          <Choice name="calendario" value="comum" checked={!own} onChoose={() => setOwn(false)}>
            Calendário comum
          </Choice>
          <Choice name="calendario" value="proprio" checked={own} onChoose={() => setOwn(true)}>
            Meses do meu mundo
          </Choice>
        </div>
      )}
      <div className="max-w-32 space-y-1.5">
        <Label htmlFor="mundo-ano">Ano</Label>
        <Input
          id="mundo-ano"
          type="number"
          inputMode="numeric"
          required
          min={1}
          max={WORLD_LIMITS.year}
          value={year}
          onChange={(event) => setYear(event.target.value)}
        />
      </div>
      {own && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="mundo-semana">Dias da semana</Label>
            <Input
              id="mundo-semana"
              required
              value={weekdays}
              placeholder="Lua, Ferro, Rio, Brasa, Sal"
              onChange={(event) => setWeekdays(event.target.value)}
            />
            <p className="text-muted-foreground text-xs">Separe por vírgula.</p>
          </div>
          <div role="group" aria-label="Meses" className="space-y-2">
            <div className="text-muted-foreground grid grid-cols-[minmax(0,1fr)_5rem_2.75rem] gap-2 text-sm">
              <span>Mês</span>
              <span>Dias</span>
            </div>
            {months.map((month, index) => (
              <div
                key={month.id}
                className="grid grid-cols-[minmax(0,1fr)_5rem_2.75rem] items-center gap-2"
              >
                <Input
                  aria-label={`Nome do mês ${index + 1}`}
                  required
                  maxLength={WORLD_LIMITS.name}
                  value={month.name}
                  onChange={(event) => change(month.id, { name: event.target.value })}
                />
                <Input
                  aria-label={`Dias do mês ${index + 1}`}
                  type="number"
                  inputMode="numeric"
                  required
                  min={1}
                  max={WORLD_LIMITS.days}
                  value={month.days}
                  onChange={(event) => change(month.id, { days: event.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Tirar o mês ${month.name.trim() || index + 1}`}
                  disabled={months.length === 1}
                  onClick={() => setMonths(months.filter((other) => other.id !== month.id))}
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))}
            {months.length < WORLD_LIMITS.months && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setMonths([
                    ...months,
                    { id: world.newMonthId(), name: '', days: months.at(-1)?.days ?? '30' },
                  ])
                }
              >
                <PlusIcon /> Mês
              </Button>
            )}
          </div>
        </>
      )}
      {lost > 0 && (
        <p role="status" className="text-sm">
          {lost === 1
            ? '1 acontecimento será apagado com o mês que você tirou.'
            : `${lost} acontecimentos serão apagados com os meses que você tirou.`}
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <DialogFooter>
        {calendar && <RemoveCalendar campaignId={campaignId} />}
        <Button type="submit">{calendar ? 'Salvar' : 'Criar'}</Button>
      </DialogFooter>
    </form>
  );
}

function RemoveCalendar({ campaignId }: { campaignId: string }) {
  const { world } = useServices();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" className="text-destructive sm:mr-auto">
          Apagar calendário
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar o calendário do mundo?</AlertDialogTitle>
          <AlertDialogDescription>
            A data e todos os acontecimentos somem, também para os jogadores.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void world.remove(campaignId)}>
            Apagar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
