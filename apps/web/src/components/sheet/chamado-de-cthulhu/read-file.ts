import { fichaNova, juntaCriado, leArquivo, leCriado } from '@tabula/chamado-de-cthulhu';
import type { DeviceRepository } from '@tabula/domain';
import type { ReadFile } from '../loose-file';
import { pictureOf } from '../picture';
import { MADE_KEY } from './kept-key';
import { changesOf } from './saving';

/** Os personagens do arquivo da ficha avulsa, com a folha inteira. `null` se for outra coisa. */
export async function readCharacters(
  device: DeviceRepository,
  text: string,
): Promise<ReadFile | null> {
  const file = leArquivo(text);
  if (!file) return null;
  // As criações do arquivo ficam neste aparelho, junto das que a pessoa já tem.
  const kept = (await device.listKept(MADE_KEY)).find(([key]) => key === MADE_KEY)?.[1];
  const mine = leCriado(kept === undefined ? null : JSON.parse(kept));
  await device.setKept(MADE_KEY, JSON.stringify(juntaCriado(mine, file.criado)));
  return {
    characters: file.fichas.map(({ ficha, mesa }) => ({
      name: ficha.nome.trim() || 'Sem nome',
      // Uma ficha que não cabe, por causa das fotos, entra sem elas nem o tema.
      values:
        changesOf(ficha, mesa) ??
        changesOf({ ...ficha, qd: [], tm: {} }, mesa) ??
        changesOf(fichaNova(ficha.amb), mesa) ??
        {},
      image: pictureOf(ficha.img),
    })),
    creatures: file.guardiao ? 1 : 0,
  };
}
