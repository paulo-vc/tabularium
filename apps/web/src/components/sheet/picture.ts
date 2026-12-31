const DATA_URL = /^data:(image\/[a-z+.-]+);base64,(.+)$/s;

/** A imagem de um endereço `data:`. Sem `fetch`, que o app de computador e outros sites proíbem. */
export function pictureOf(url: string): Blob | null {
  const [, type, text] = DATA_URL.exec(url) ?? [];
  if (!type || !text) return null;
  try {
    return new Blob([Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0))], { type });
  } catch {
    return null;
  }
}
