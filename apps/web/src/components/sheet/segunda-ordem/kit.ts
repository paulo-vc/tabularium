import type { DeviceRepository } from '@tabula/domain';
import type * as SegundaOrdem from '@tabula/segunda-ordem';

export type Kit = typeof SegundaOrdem;

const PREFIX = 'segunda-ordem:';
const ART = `${PREFIX}arte`;
/** Estas são de cada mesa (ou de cada ficha); o resto vale para o aparelho inteiro. */
const LOCAL = /^op2:(lista$|f:|mesa$|rascC?$)/;
const WRITE_DELAY_MS = 250;

/** Escritas à espera, para não gravar a cada tecla. */
const waiting = new Map<string, string | null>();
let timer: ReturnType<typeof setTimeout> | undefined;
let art: Promise<void> | undefined;

/** Grava já o que está à espera. */
export async function flushKit(device: DeviceRepository): Promise<void> {
  clearTimeout(timer);
  timer = undefined;
  const writes = [...waiting];
  waiting.clear();
  for (const [key, value] of writes) await device.setKept(key, value);
}

/**
 * Prepara a ficha para um dono (a campanha do Mestre, ou a ficha de quem joga). As criações, os
 * temas e as imagens entram antes do código, que lê tudo isso ao carregar.
 */
export async function openKit(device: DeviceRepository, owner: string): Promise<Kit> {
  await flushKit(device);
  const [{ abreLoja }, saved] = await Promise.all([
    import('@tabula/segunda-ordem/loja'),
    device.listKept(PREFIX),
    (art ??= loadArt(device)),
  ]);
  const mine = `${PREFIX}${owner}/`;
  const data: [string, string][] = [];
  for (const [key, value] of saved) {
    const shared = key.slice(PREFIX.length);
    if (shared.startsWith('op2:')) {
      if (!LOCAL.test(shared)) data.push([shared, value]);
    } else if (key.startsWith(mine)) data.push([key.slice(mine.length), value]);
  }
  abreLoja(data, (key, value) => {
    waiting.set(LOCAL.test(key) ? mine + key : PREFIX + key, value);
    timer ??= setTimeout(() => {
      void flushKit(device).catch((error: unknown) =>
        console.error('Falha ao guardar a mesa da Segunda Ordem', error),
      );
    }, WRITE_DELAY_MS);
  });
  return import('@tabula/segunda-ordem');
}

async function loadArt(device: DeviceRepository): Promise<void> {
  const [{ lePacote, poePacote }, saved] = await Promise.all([
    import('@tabula/segunda-ordem/arte'),
    device.listKept(ART),
  ]);
  const images = lePacote(saved[0]?.[1] ?? '');
  if (images) poePacote(images);
}

/** Guarda o arquivo de imagens da pessoa. Vale a partir da próxima abertura do app. */
export async function saveArt(device: DeviceRepository, text: string): Promise<number | null> {
  const { lePacote } = await import('@tabula/segunda-ordem/arte');
  const images = lePacote(text);
  if (!images) return null;
  await device.setKept(ART, text);
  return Object.keys(images).length;
}
