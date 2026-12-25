import { MonitorUpIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  chosenScene,
  OBS_BACKGROUNDS,
  openObsWindow,
  setObsSettings,
  type ObsSettings,
} from '@/lib/obs';
import { isDesktopApp } from '@/lib/open-external';
import { ObsStage } from './ObsStage';
import { useObsSettings } from './use-obs-settings';

const PARTS: { key: 'group' | 'turns' | 'roll'; label: string }[] = [
  { key: 'group', label: 'Grupo e PV' },
  { key: 'turns', label: 'Ordem do combate' },
  { key: 'roll', label: 'Última rolagem' },
];

const EXAMPLE = {
  group: [
    { id: 'ilda', name: 'Ilda', life: 0.82 },
    { id: 'tome', name: 'Tomé', life: 0.27 },
    { id: 'vesna', name: 'Vesna', life: 1 },
  ],
  turns: [
    { id: 'ilda', name: 'Ilda', initiative: 21, active: false },
    { id: 'faroleiro', name: 'O Faroleiro', initiative: 17, active: true },
    { id: 'tome', name: 'Tomé', initiative: 12, active: false },
    { id: 'vesna', name: 'Vesna', initiative: 9, active: false },
  ],
  roll: { id: 'exemplo', title: 'Tomé, Percepção', total: 19, expression: '1d20+5' },
};

/** A janela para capturar no OBS. Só no computador: o celular não abre uma segunda janela. */
export function ObsPanel() {
  const settings = useObsSettings();
  if (!isDesktopApp()) return null;
  const open = () =>
    openObsWindow().catch((error: unknown) => {
      console.error('Falha ao abrir a janela do OBS', error);
      toast.error('Não foi possível abrir a janela do OBS');
    });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MonitorUpIcon className="size-5" />
          <h2>Tela para o OBS</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="@container">
        <div className="grid items-start gap-5 @xl:grid-cols-[minmax(0,1fr)_13rem]">
          <div className="space-y-2">
            <div role="img" aria-label="Exemplo da tela">
              <ObsStage
                scene={chosenScene(EXAMPLE, settings)}
                className="aspect-video w-full rounded-md"
              />
            </div>
            <p className="text-muted-foreground text-xs">
              No OBS, use Captura de janela e o filtro Chroma Key. Não minimize a janela.
            </p>
          </div>
          <div className="space-y-4">
            <div role="group" aria-label="O que mostrar" className="space-y-2.5">
              {PARTS.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-2">
                  <Checkbox
                    id={`obs-${key}`}
                    checked={settings[key]}
                    onCheckedChange={(value) =>
                      setObsSettings({ [key]: value === true } as Partial<ObsSettings>)
                    }
                  />
                  <Label htmlFor={`obs-${key}`} className="font-normal">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="obs-fundo">Cor do fundo</Label>
              <Select
                value={settings.background}
                onValueChange={(background) => setObsSettings({ background })}
              >
                <SelectTrigger id="obs-fundo" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OBS_BACKGROUNDS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button size="sm" onClick={() => void open()}>
              Abrir janela
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
