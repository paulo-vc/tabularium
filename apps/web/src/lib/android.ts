/**
 * O que o motor do Android (WebView) não faz sozinho: salvar um arquivo e imprimir. O outro lado
 * é `apps/desktop/android/MainActivity.kt`, que põe este objeto na página.
 */
interface AndroidBridge {
  /** Começa um arquivo. As partes vêm em base64, para uma cópia grande caber na memória. */
  saveStart(name: string, type: string): void;
  savePart(base64: string): void;
  /** Pergunta onde salvar. A resposta chega por `window.tabulariumSaved`. */
  saveEnd(): void;
  print(title: string): void;
}

declare global {
  interface Window {
    TabulariumAndroid?: AndroidBridge;
    tabulariumSaved?: ((saved: boolean) => void) | undefined;
  }
}

const PART = 384 * 1024;

const toBase64 = (part: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^[^,]*,/, ''));
    reader.onerror = () => reject(reader.error ?? new Error('Falha ao ler o arquivo'));
    reader.readAsDataURL(part);
  });

/** Salva onde a pessoa escolher. `false`: ela desistiu ou não deu para gravar. */
export async function saveOnAndroid(
  bridge: AndroidBridge,
  name: string,
  file: Blob,
): Promise<boolean> {
  bridge.saveStart(name, file.type || 'application/octet-stream');
  for (let at = 0; at < file.size; at += PART) {
    bridge.savePart(await toBase64(file.slice(at, at + PART)));
  }
  return new Promise((resolve) => {
    window.tabulariumSaved?.(false);
    window.tabulariumSaved = (saved) => {
      window.tabulariumSaved = undefined;
      resolve(saved);
    };
    bridge.saveEnd();
  });
}

/** Imprime a página, ou a salva em PDF. */
export function printPage(): void {
  if (window.TabulariumAndroid) window.TabulariumAndroid.print(document.title);
  else window.print();
}
