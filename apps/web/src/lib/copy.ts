import { toast } from 'sonner';

/** Copia e avisa. `what` em "Código copiado". */
export async function copyText(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copiado`);
  } catch {
    toast.error('Não foi possível copiar', {
      description: 'Selecione o texto e copie manualmente.',
    });
  }
}
