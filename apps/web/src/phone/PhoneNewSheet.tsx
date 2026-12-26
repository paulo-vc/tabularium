import type { RegistryEntry, SystemTemplate } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { SystemIcon } from '@/components/SystemIcon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRegistryIndex } from '@/components/use-registry-index';
import { systemTheme } from '@/components/use-system-accent';
import { Choice } from './Choice';
import { HexPortrait } from './HexPortrait';
import { PhonePage } from './PhonePage';

interface Option {
  id: string;
  name: string;
  template?: SystemTemplate;
  /** Do catálogo da comunidade: baixa ao criar a ficha. */
  entry?: RegistryEntry;
}

/** Nome e sistema. Os do catálogo aparecem junto com os que já estão no aparelho. */
export function PhoneNewSheet() {
  const { catalog, sheets, registry } = useServices();
  const [, navigate] = useLocation();
  const templates = useLiveQuery(() => catalog.list(), [catalog]);
  const { state } = useRegistryIndex();
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!templates) return null;

  const options: Option[] = [
    ...templates.map((template) => ({ id: template.id, name: template.name, template })),
    ...(state.status === 'pronto' ? state.index.templates : [])
      .filter((entry) => registry.statusOf(entry, undefined).kind === 'disponivel')
      .filter((entry) => !templates.some((template) => template.id === entry.id))
      .map((entry) => ({ id: entry.id, name: entry.name, entry })),
  ];
  const selected = options.find((option) => option.id === chosen) ?? options[0];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || !name.trim()) return;
    setBusy(true);
    try {
      if (selected.entry) {
        const installed = await registry.install(selected.entry);
        if (!installed.ok) {
          toast.error('Não foi possível baixar o sistema', {
            description: installed.issues[0]?.message,
          });
          return;
        }
      }
      const sheet = await sheets.create({ name, templateId: selected.id });
      navigate(`/fichas/${sheet.id}`, { replace: true });
    } catch (error) {
      toast.error('Não foi possível criar a ficha', { description: String(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PhonePage title="Nova ficha">
      <form onSubmit={submit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="nova-ficha-nome" className="text-base font-semibold">
            Nome do personagem
          </Label>
          <Input
            id="nova-ficha-nome"
            value={name}
            maxLength={100}
            autoComplete="off"
            className="h-12 text-base"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <fieldset className="min-w-0 space-y-2">
          <legend className="mb-2 font-semibold">Sistema</legend>
          {options.map((option) => (
            <Choice
              key={option.id}
              name="nova-ficha-sistema"
              checked={option === selected}
              onChoose={() => setChosen(option.id)}
              theme={systemTheme(option.template)}
              mark={
                option.template?.icon ? (
                  <SystemIcon icon={option.template.icon} name={option.name} className="size-9" />
                ) : (
                  <HexPortrait
                    name={option.name}
                    portrait={undefined}
                    className="h-9 w-10 text-lg"
                  />
                )
              }
              title={option.name}
              detail={option.entry && 'Baixa ao criar'}
            />
          ))}
        </fieldset>
        <Button
          type="submit"
          className="h-12 w-full text-base"
          disabled={!name.trim() || !selected || busy}
        >
          Criar ficha
        </Button>
      </form>
    </PhonePage>
  );
}
