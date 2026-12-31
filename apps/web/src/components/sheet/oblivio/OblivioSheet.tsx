import { FolhaDeOblivio, type Ficha } from '@tabula/oblivio';
import {
  PORTRAIT_LARGE_SIDE,
  type CompiledTemplate,
  type DerivedValues,
  type FieldValue,
  type Portrait,
  type SheetValues,
} from '@tabula/domain';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { SheetDock } from '@/components/live/SheetDock';
import { useLiveSession } from '@/components/live/use-live-session';
import { pictureOf } from '../picture';
import { changesFrom } from '../saved-sheet';
import { useTableRoll } from '../use-table-roll';
import { SheetMemory } from './memory';
import { changesOf, TOO_BIG } from './saving';
import { actionOf, sceneOf } from './stage';

interface Props {
  sheetId: string;
  sheetName: string;
  /** Sem ele (o Mestre vendo a ficha de um jogador), o nome e o retrato ficam só para ver. */
  onRename?: ((next: string) => void) | undefined;
  portrait: Portrait | undefined;
  compiled: CompiledTemplate;
  values: SheetValues;
  derived: DerivedValues;
  onChange: (fieldId: string, value: FieldValue) => void;
  newItemId: () => string;
  notes?: ReactNode | undefined;
  back: ReactNode;
  tools: ReactNode;
  menu: ReactNode;
  campaignId?: string | undefined;
}

/** A folha "Oblívio", do jeito que ela é fora do app, ligada à mesa. */
export function OblivioSheet({
  sheetId,
  sheetName,
  onRename,
  portrait,
  values,
  onChange,
  notes,
  back,
  tools,
  menu,
  campaignId,
}: Props) {
  const { sheets, session, diceTable } = useServices();
  const live = useLiveSession();
  const [memory] = useState(() => new SheetMemory());
  const latest = useRef(values);
  useEffect(() => {
    latest.current = values;
  }, [values]);
  const roll = useTableRoll({
    // O Mestre rolando pela ficha do jogador: o registro mostra de quem é o teste.
    prefix: onRename ? '' : `${sheetName}: `,
    campaignId,
  });
  const read = memory.read(values, portrait?.src ?? '');

  const save = useCallback(
    (sheet: Ficha) => {
      const next = changesOf(sheet);
      if (!next) {
        toast.error('A ficha ficou grande demais', TOO_BIG);
        return;
      }
      memory.keep({ ...latest.current, ...next }, sheet);
      for (const [id, value] of changesFrom(latest.current, next)) onChange(id, value);
      latest.current = { ...latest.current, ...next };
      if (!onRename) return;
      const name = sheet.nome.trim();
      if (name && name !== sheetName) onRename(name);
      if (memory.changePicture(sheet.portrait)) {
        void (async () => {
          if (!sheet.portrait) return sheets.removePortrait(sheetId);
          const file = pictureOf(sheet.portrait);
          if (!file) return;
          const result = await sheets.setPortrait(sheetId, file, PORTRAIT_LARGE_SIDE);
          if (!result.ok) {
            toast.error('Não foi possível guardar a imagem', { description: result.error.message });
          }
        })().catch((error: unknown) => console.error('Falha ao guardar o retrato', error));
      }
    },
    [memory, onChange, onRename, sheetName, sheets, sheetId],
  );

  const mine = live.kind === 'jogador' && live.sheetId === sheetId ? live : null;
  const scene = mine?.stage ? sceneOf(mine.stage, mine.stagePictures) : null;

  return (
    <>
      <FolhaDeOblivio
        ponte={{
          nome: sheetName,
          ficha: read,
          aoMudar: save,
          aoRolar: roll,
          fechaDados: () => diceTable.close(),
          voltar: back,
          ferramentas: tools,
          menu,
          notas: notes,
          palco: scene
            ? {
                cena: scene,
                eu: sheetId,
                joga: (play) => session.playStage(actionOf(play)),
                passa: () => session.passTurn(sheetId),
              }
            : undefined,
        }}
      />
      {/* No palco já estão a ordem e o fim da vez. */}
      <SheetDock sheetId={sheetId} combat={!scene} />
    </>
  );
}
