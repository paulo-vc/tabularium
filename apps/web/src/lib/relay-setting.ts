import { DEFAULT_RELAY_URL } from '@tabula/sync/webrtc';

const STORAGE_KEY = 'tabula:relay-url';

/** URL do relay WebSocket definida no build ou padrão do Tabularium. */
export const BUILTIN_RELAY_URL = (
  (import.meta.env.VITE_RELAY_URL as string | undefined) || DEFAULT_RELAY_URL
).trim();

/** URL do relay configurada pelo usuário neste aparelho (ou string vazia). */
export function storedRelayUrl(): string {
  try {
    return localStorage.getItem(STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

/** Salva (ou limpa, se vazio) a URL do relay neste aparelho. */
export function saveRelayUrl(raw: string): string {
  const value = raw.trim();
  try {
    if (value) localStorage.setItem(STORAGE_KEY, value);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sem acesso ao storage (modo privado restrito).
  }
  return value;
}

/** URL de relay ativa: escolha do aparelho primeiro, senão a do build. */
export function activeRelayUrl(): string | undefined {
  const chosen = storedRelayUrl() || BUILTIN_RELAY_URL;
  return chosen || undefined;
}
