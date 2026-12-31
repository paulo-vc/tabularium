import { fichaNova, juntaCriado, leArquivo, leCriado } from '@tabula/oblivio';
import type { DeviceRepository } from '@tabula/domain';
import type { ReadFile } from '../loose-file';
import { pictureOf } from '../picture';
import { MADE_KEY } from './kept-key';
import { changesOf } from './saving';

/** As Personas do arquivo da ficha avulsa, com a folha inteira. `null` se for outra coisa. */
export async function readCharacters(
  device: DeviceRepository,
  text: string,
): Promise<ReadFile | null> {
  const file = leArquivo(text);
  if (!file) return null;
  const { am, fi } = file.criado;
  if (am.length || fi.length) {
    // O que o arquivo da mesa traz fica neste aparelho, junto do que a pessoa já tem.
    const kept = (await device.listKept(MADE_KEY)).find(([key]) => key === MADE_KEY)?.[1];
    const mine = leCriado(kept === undefined ? null : JSON.parse(kept));
    await device.setKept(MADE_KEY, JSON.stringify(juntaCriado(mine, file.criado)));
  }
  return {
    characters: file.fichas.map((sheet) => ({
      name: sheet.nome.trim() || 'Sem nome',
      // Uma ficha que não cabe, por causa das fotos, entra sem elas.
      values:
        changesOf(sheet) ??
        changesOf({
          ...sheet,
          aj: {},
          inv: sheet.inv.map((item) =>
            item.img.startsWith('data:') ? { ...item, img: '' } : item,
          ),
        }) ??
        changesOf(fichaNova()) ??
        {},
      image: pictureOf(sheet.portrait),
    })),
    creatures: file.mesa ? 1 : 0,
  };
}
