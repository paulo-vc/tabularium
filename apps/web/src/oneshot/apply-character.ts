import type { SheetService } from '@/app/sheets';
import type { OneShotCharacter } from './pacote';

/** Põe o personagem pronto na ficha. */
export async function applyCharacter(
  sheets: SheetService,
  sheetId: string,
  character: OneShotCharacter,
): Promise<void> {
  // Em sequência: cada gravação lê a ficha inteira, e em paralelo uma apagaria a outra.
  await sheets.setValue(sheetId, 'personagem', character.id);
  await sheets.setValue(sheetId, 'pv', { current: character.pv, max: character.pv });
  await sheets.setValue(sheetId, 'pd', { current: character.pd, max: character.pd });
}
