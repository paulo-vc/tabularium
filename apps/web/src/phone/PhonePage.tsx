import { ArrowLeftIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';

export function BackButton({
  href = '/fichas',
  label = 'Voltar às fichas',
}: {
  href?: string;
  label?: string;
}) {
  return (
    <Button variant="ghost" size="icon" className="size-11 shrink-0" asChild>
      <Link href={href} aria-label={label}>
        <ArrowLeftIcon />
      </Link>
    </Button>
  );
}

/** Uma tela do celular fora da ficha: voltar, o nome da tela e o conteúdo. */
export function PhonePage({
  title,
  cover,
  children,
}: {
  title: string;
  /** Imagem de borda a borda, logo abaixo do cabeçalho. */
  cover?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="cabecalho sticky top-0 z-10 flex h-14 items-center gap-1 px-1.5 backdrop-blur print:hidden">
        <BackButton />
        <p className="font-heading min-w-0 truncate text-xl font-semibold">{title}</p>
      </header>
      <main className="w-full flex-1 pb-[calc(var(--pedido,0px)+var(--vez,0px)+2rem)]">
        {cover}
        <div className="mx-auto w-full max-w-2xl px-4 pt-6">{children}</div>
      </main>
    </>
  );
}
