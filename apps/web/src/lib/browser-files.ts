import type { ExportFile } from '@/app/files';
import { saveOnAndroid } from './android';

/** Salva o arquivo no aparelho. `false`: no Android, a pessoa desistiu de escolher o lugar. */
export async function downloadFile({
  filename,
  content,
  type = 'application/json',
}: ExportFile): Promise<boolean> {
  const file = new Blob([content], { type });
  if (window.TabulariumAndroid) return saveOnAndroid(window.TabulariumAndroid, filename, file);
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Dá tempo ao navegador para iniciar o download antes de liberar a URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Abre o seletor de arquivos e devolve o arquivo escolhido (ou `null`). Quem chama verifica
 * o tamanho antes de ler o conteúdo, para não carregar arquivos enormes na memória.
 */
export function pickFile(accept = '.json,application/json'): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}
