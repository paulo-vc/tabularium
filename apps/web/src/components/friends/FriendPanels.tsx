import { formatCodeInput } from '@tabula/sync';
import { useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { encode } from 'uqr';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { copyText } from '@/lib/copy';

/** Painel da página Amigos: cantoneiras, título com hachura e, à direita, um número. */
export function Panel({
  title,
  aside,
  className,
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn('cantoneiras bg-card rounded-md border p-4.5', className)}>
      <h2 className="font-heading mb-3 flex items-center gap-2.5 text-lg leading-none font-semibold tracking-wide uppercase">
        {title}
        <span aria-hidden className="hachura h-1.5 flex-1" />
        {aside}
      </h2>
      {children}
    </section>
  );
}

/** O mesmo painel numa janela, aberta por um botão (celular). */
export function PanelDialog({
  title,
  trigger,
  children,
}: {
  title: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined} className="cantoneiras rounded-md p-5">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

/** Pedir amizade pelo código da outra pessoa. */
export function AddFriend({ onDone }: { onDone?: () => void }) {
  const { friends } = useServices();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await friends.add(code);
    if (!result.ok) {
      setProblem(result.error.message);
      return;
    }
    // Quem já começou a digitar outro não o perde.
    setCode((current) => (current === code ? '' : current));
    toast.success(result.value.status === 'amigo' ? 'Vocês já são amigos' : 'Pedido enviado');
    onDone?.();
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="codigo-amigo" className="text-muted-foreground font-normal">
          Código da pessoa
        </Label>
        <Input
          id="codigo-amigo"
          value={code}
          placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-11 font-mono"
          aria-invalid={problem !== null}
          aria-describedby={problem ? 'codigo-amigo-erro' : undefined}
          onChange={(event) => {
            setCode(formatCodeInput(event.target.value));
            setProblem(null);
          }}
        />
        {problem && (
          <p id="codigo-amigo-erro" className="text-destructive text-sm">
            {problem}
          </p>
        )}
      </div>
      <Button type="submit" className="h-11 w-full" disabled={!code.trim()}>
        Enviar pedido
      </Button>
    </form>
  );
}

/** O código deste aparelho, para passar a quem vai adicionar. */
export function MyCode({ code }: { code: string }) {
  return (
    <div className="space-y-3">
      <output
        aria-label="Seu código"
        className="block font-mono text-[1.0625rem] font-semibold whitespace-nowrap select-all"
      >
        {code}
      </output>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-10" onClick={() => void copyText(code, 'Código')}>
          Copiar código
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="h-10">
              Mostrar QR
            </Button>
          </DialogTrigger>
          <DialogContent
            aria-describedby={undefined}
            className="cantoneiras justify-items-center rounded-md p-6 sm:max-w-xs"
          >
            <DialogHeader className="w-full">
              <DialogTitle>Seu código</DialogTitle>
            </DialogHeader>
            <QrCode text={code} />
            <p className="font-mono text-sm font-semibold whitespace-nowrap">{code}</p>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

/** Sempre escuro no claro: muitos leitores não leem o contrário. */
function QrCode({ text }: { text: string }) {
  const { data, size } = encode(text, { border: 2 });
  const path = data
    .flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return (
    <svg
      role="img"
      aria-label={`QR do código ${text}`}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="aspect-square w-full max-w-60 rounded-sm"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#121110" />
    </svg>
  );
}

/** Primeira vez sem nome no aparelho: os amigos precisam saber quem é. */
export function FirstName() {
  const { friends } = useServices();
  const [name, setName] = useState('');
  return (
    <Panel title="Seu nome" className="max-w-md">
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) void friends.signUp(name.trim());
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="nome-amigos" className="text-muted-foreground font-normal">
            Como os amigos verão você
          </Label>
          <Input
            id="nome-amigos"
            value={name}
            maxLength={100}
            className="h-11"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <Button type="submit" className="h-11 w-full" disabled={!name.trim()}>
          Continuar
        </Button>
      </form>
    </Panel>
  );
}
