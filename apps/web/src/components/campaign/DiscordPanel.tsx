import type { DiscordChoices, Issue, Result } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { LoaderCircleIcon, MegaphoneIcon } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const CHOICES: { key: keyof DiscordChoices; label: string }[] = [
  { key: 'scheduled', label: 'Sessão marcada ou mudou de dia' },
  { key: 'started', label: 'Sessão começou' },
  { key: 'canceled', label: 'Sessão desmarcada' },
];

/**
 * Avisos das sessões num canal do Discord. Depois de ligado, o endereço não aparece mais: quem
 * o vê (numa transmissão, por exemplo) consegue escrever no canal.
 */
export function DiscordPanel({ campaignId }: { campaignId: string }) {
  const { discord } = useServices();
  const base = useId();
  const saved = useLiveQuery(
    async () => (await discord.get(campaignId)) ?? null,
    [discord, campaignId],
  );
  const [url, setUrl] = useState('');
  const [draft, setDraft] = useState<DiscordChoices>({
    scheduled: true,
    started: true,
    canceled: true,
  });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (saved === undefined) return null;
  const choices = saved ?? draft;

  const run = async (send: () => Promise<Result<void, Issue>>) => {
    setBusy(true);
    setProblem(null);
    const result = await send();
    setBusy(false);
    if (!result.ok) return setProblem(result.error.message);
    setUrl('');
    toast.success('Mensagem de teste enviada', { description: 'Confira o canal no Discord.' });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => (saved ? discord.test(campaignId) : discord.connect(campaignId, url, draft)));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MegaphoneIcon className="size-5" />
          <h2>Avisos no Discord</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="max-w-xl space-y-4">
          {saved ? (
            <p className="text-sm">Ligado a um canal.</p>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor={`${base}-url`}>Endereço do webhook</Label>
              <Input
                id={`${base}-url`}
                value={url}
                autoComplete="off"
                spellCheck={false}
                placeholder="https://discord.com/api/webhooks/…"
                aria-describedby={`${base}-ajuda`}
                aria-invalid={problem !== null}
                onChange={(event) => setUrl(event.target.value)}
              />
              <p id={`${base}-ajuda`} className="text-muted-foreground text-xs">
                No Discord: Editar canal › Integrações › Webhooks › Copiar URL. Quem tem esse
                endereço escreve no canal, então ele fica só neste aparelho.
              </p>
            </div>
          )}
          <div role="group" aria-label="O que avisar" className="space-y-2.5">
            {CHOICES.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-2">
                <Checkbox
                  id={`${base}-${key}`}
                  checked={choices[key]}
                  onCheckedChange={(value) => {
                    const change = { [key]: value === true };
                    if (saved) void discord.choose(campaignId, change);
                    else setDraft((current) => ({ ...current, ...change }));
                  }}
                />
                <Label htmlFor={`${base}-${key}`} className="font-normal">
                  {label}
                </Label>
              </div>
            ))}
          </div>
          {problem && (
            <p role="alert" className="text-destructive text-sm">
              {problem}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              size="sm"
              variant={saved ? 'outline' : 'default'}
              disabled={busy || (!saved && !url.trim())}
            >
              {busy && <LoaderCircleIcon className="animate-spin" />}
              {saved ? 'Testar' : 'Salvar e testar'}
            </Button>
            {saved && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setProblem(null);
                  void discord.disconnect(campaignId);
                }}
              >
                Desligar
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
