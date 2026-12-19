import {
  MAX_IMAGE_BYTES,
  MAX_IMAGE_SIDE,
  sniffImageMime,
  type ImageMime,
  type SheetValues,
} from '@tabula/domain';

export interface ProcessedImage {
  data: Uint8Array;
  mime: ImageMime;
  width: number;
  height: number;
}

/** Até onde reduzir: lado maior e tamanho final. */
export interface ImageLimits {
  maxSide: number;
  maxBytes: number;
}

/** Imagens da cutscene: em tela cheia, até 1600 px e 2 MB. */
export const CUTSCENE_LIMITS: ImageLimits = { maxSide: MAX_IMAGE_SIDE, maxBytes: MAX_IMAGE_BYTES };

/** Reduz e converte uma imagem escolhida pelo usuário (injetável: nos testes, uma falsa). */
export type ImageProcessor = (file: Blob, limits?: ImageLimits) => Promise<ProcessedImage>;

/** Arquivos maiores que isso nem são abertos (fotos de celular costumam ter 3 a 8 MB). */
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/** Tentativas, da melhor qualidade para a menor, até caber no tamanho máximo. */
const ATTEMPTS = [
  { scale: 1, quality: 0.85 },
  { scale: 1, quality: 0.72 },
  { scale: 0.8, quality: 0.68 },
  { scale: 0.6, quality: 0.6 },
  { scale: 0.45, quality: 0.55 },
  { scale: 0.35, quality: 0.5 },
];

/**
 * Redimensiona (lado maior até `limits.maxSide`, 1600 px na cutscene) e converte para WebP (JPEG se o navegador não gera
 * WebP). O resultado é sempre um bitmap novo: metadados e qualquer conteúdo embutido no
 * arquivo original ficam para trás, e o tipo final é conferido pelos primeiros bytes.
 */
export const processImage: ImageProcessor = async (file, limits = CUTSCENE_LIMITS) => {
  if (file.size > MAX_INPUT_BYTES) throw new Error('A imagem é grande demais (até 25 MB).');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Não foi possível abrir a imagem. Use PNG, JPEG ou WebP.');
  }
  try {
    for (const attempt of ATTEMPTS) {
      const side = Math.round(limits.maxSide * attempt.scale);
      const { quality } = attempt;
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('O navegador não conseguiu processar a imagem.');
      context.drawImage(bitmap, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', quality),
      );
      if (!blob || blob.size > limits.maxBytes) continue;
      const data = new Uint8Array(await blob.arrayBuffer());
      const mime = sniffImageMime(data);
      if (mime) return { data, mime, width, height };
    }
    throw new Error('A imagem não ficou pequena o bastante. Tente outra.');
  } finally {
    bitmap.close();
  }
};

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  // Em pedaços: `String.fromCharCode(...bytes)` estoura a pilha com arquivos maiores.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** Imagem embutida num registro (data URL), como o retrato da ficha e a capa da campanha. */
export interface EmbeddedImage {
  src: string;
  width: number;
  height: number;
}

/** Miniaturas de itens, armas, rituais e vínculos: 160 px WebP, até ~7 KB (cabe em campo texto). */
export const MINI_IMAGE_LIMITS = { maxSide: 160, maxChars: 9_600 } as const;

const SAFE_DATA_IMAGE_RE = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/;

/** Confere se uma string guardada num campo de ficha é uma imagem data URL segura. */
export function isSafeDataImage(src: string | undefined): src is string {
  return (
    typeof src === 'string' &&
    src.length <= MINI_IMAGE_LIMITS.maxChars &&
    SAFE_DATA_IMAGE_RE.test(src)
  );
}

/**
 * Quanto as fotos dos itens podem ocupar numa ficha, somadas. A ficha inteira vai ao Mestre numa
 * mensagem de até 512 KB, junto com o retrato (até 120 mil caracteres) e os textos.
 */
export const SHEET_IMAGES_MAX_CHARS = 200_000;

/** Caracteres já usados pelas fotos guardadas nas listas da ficha. */
export function sheetImagesChars(values: SheetValues): number {
  let total = 0;
  for (const value of Object.values(values)) {
    if (!Array.isArray(value)) continue;
    for (const item of value) {
      if (typeof item !== 'object') continue;
      for (const entry of Object.values(item.values)) {
        if (typeof entry === 'string' && entry.startsWith('data:image/')) total += entry.length;
      }
    }
  }
  return total;
}

/**
 * Reduz a imagem e a devolve como data URL que cabe em `maxChars` (o base64 cresce 4/3).
 * Lança um erro com mensagem para o usuário se a imagem não servir.
 */
export async function embedImage(
  process: ImageProcessor,
  file: Blob,
  limits: { maxSide: number; maxChars: number },
): Promise<EmbeddedImage> {
  const processed = await process(file, {
    maxSide: limits.maxSide,
    maxBytes: Math.floor((limits.maxChars - 100) * 0.75),
  });
  return {
    src: `data:${processed.mime};base64,${toBase64(processed.data)}`,
    width: processed.width,
    height: processed.height,
  };
}
