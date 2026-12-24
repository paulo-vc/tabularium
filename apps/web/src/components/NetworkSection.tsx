import { diagnoseNetwork, type NatType } from '@tabula/sync/network';
import { CircleCheckIcon, LoaderCircleIcon, TriangleAlertIcon, WifiIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { BUILTIN_RELAY_URL, saveRelayUrl, storedRelayUrl } from '@/lib/relay-setting';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Tone = 'ok' | 'aviso' | 'erro';

/** O resultado do diagnóstico em linguagem de mesa: o que esperar e o que fazer. */
const RESULT: Record<NatType, { tone: Tone; title: string; detail: string }> = {
  aberto: {
    tone: 'ok',
    title: 'Sua rede conecta direto.',
    detail: 'A mesa deve se conectar sem problema.',
  },
  cone: {
    tone: 'ok',
    title: 'Sua rede conecta direto.',
    detail: 'É o tipo de rede mais comum, e a mesa deve se conectar sem problema.',
  },
  simetrico: {
    tone: 'aviso',
    title: 'Sua rede é restritiva.',
    detail:
      'Comum no 4G. Quando a conexão direta não abrir, o app usa o servidor de apoio, com um pouco mais de demora.',
  },
  'udp-bloqueado': {
    tone: 'erro',
    title: 'Esta rede bloqueia a conexão direta.',
    detail:
      'Acontece em redes de empresa, faculdade ou escola. O app usa o servidor de apoio; se nem ele abrir, use outra rede.',
  },
  indeterminado: {
    tone: 'aviso',
    title: 'Não deu para saber.',
    detail: 'Só um dos servidores de teste respondeu. Tente de novo daqui a pouco.',
  },
};

type State =
  | { kind: 'parado' }
  | { kind: 'testando' }
  | { kind: 'pronto'; natType: NatType }
  | { kind: 'falhou' };

/** Testa, sem conectar a ninguém, se a rede deste aparelho deixa a conexão direta abrir. */
export function NetworkSection() {
  const relayInputId = useId();
  const [state, setState] = useState<State>({ kind: 'parado' });
  const [relayDraft, setRelayDraft] = useState(() => storedRelayUrl());
  const [relaySaved, setRelaySaved] = useState(() => storedRelayUrl());
  const saveRelay = () => {
    const trimmed = relayDraft.trim();
    if (trimmed) {
      try {
        const withScheme = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `wss://${trimmed}`;
        const parsed = new URL(withScheme);
        if (!['wss:', 'ws:', 'https:', 'http:'].includes(parsed.protocol)) {
          toast.error('Endereço inválido', { description: 'Use um endereço wss:// ou https://.' });
          return;
        }
      } catch {
        toast.error('Endereço inválido', { description: 'Use um endereço wss:// ou https://.' });
        return;
      }
    }
    const next = saveRelayUrl(trimmed);
    setRelayDraft(next);
    setRelaySaved(next);
    toast.success(next ? 'Servidor relay salvo' : 'Relay personalizado removido', {
      description: 'Vale na próxima vez que você entrar ou reiniciar a sessão.',
    });
  };
  const test = async () => {
    setState({ kind: 'testando' });
    try {
      const { natType } = await diagnoseNetwork();
      setState({ kind: 'pronto', natType });
    } catch {
      setState({ kind: 'falhou' });
    }
  };
  const result = state.kind === 'pronto' ? RESULT[state.natType] : null;
  const Icon = result?.tone === 'ok' ? CircleCheckIcon : TriangleAlertIcon;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Conexão</h2>
        </CardTitle>
        <CardDescription>
          Os aparelhos da mesa se conectam direto. Quando a rede não deixa, o app usa um servidor de
          apoio.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button variant="outline" disabled={state.kind === 'testando'} onClick={() => void test()}>
          {state.kind === 'testando' ? <LoaderCircleIcon className="animate-spin" /> : <WifiIcon />}
          {state.kind === 'testando'
            ? 'Testando…'
            : state.kind === 'parado'
              ? 'Testar minha rede'
              : 'Testar de novo'}
        </Button>
        <div aria-live="polite">
          {result && (
            <div
              className={cn(
                'flex gap-2.5 rounded-lg border px-3 py-2.5 text-sm',
                result.tone === 'ok' &&
                  'border-emerald-600/40 text-emerald-700 dark:text-emerald-400',
                result.tone === 'aviso' && 'border-amber-600/40 text-amber-700 dark:text-amber-400',
                result.tone === 'erro' && 'border-destructive/50 text-destructive',
              )}
            >
              <Icon className="mt-0.5 size-4 shrink-0" />
              <p>
                <span className="font-medium">{result.title}</span>{' '}
                <span className="text-foreground/80">{result.detail}</span>
              </p>
            </div>
          )}
          {state.kind === 'falhou' && (
            <p className="text-muted-foreground text-sm">
              Não deu para testar neste aparelho. Tente de novo.
            </p>
          )}
        </div>
        <p className="text-muted-foreground text-xs">
          O teste pergunta a dois servidores públicos (Google e Cloudflare) qual é o seu endereço na
          internet. Leva alguns segundos.
        </p>
        <div className="space-y-2 border-t pt-4">
          <Label htmlFor={relayInputId}>Servidor relay próprio (opcional)</Label>
          <div className="flex flex-wrap gap-2">
            <Input
              id={relayInputId}
              value={relayDraft}
              placeholder={BUILTIN_RELAY_URL || 'wss://tabularium-relay.seu-subdominio.workers.dev'}
              className="min-w-52 flex-1 font-mono text-xs"
              onChange={(event) => setRelayDraft(event.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={relayDraft.trim() === relaySaved}
              onClick={saveRelay}
            >
              Salvar relay
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            Usado automaticamente quando a conexão direta falha (4G/5G com CGNAT ou Wi-Fi restrito).
            O tráfego vai cifrado ponta a ponta com o segredo da campanha.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
