import { FolhaDeCthulhu, NADA_CRIADO, type Criado, type Ficha } from '@tabula/chamado-de-cthulhu';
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
import { Opening } from '../Opening';
import { pictureOf } from '../picture';
import { changesFrom } from '../saved-sheet';
import { useTableRoll } from '../use-table-roll';
import { SheetMemory } from './memory';
import { changesOf, TOO_BIG } from './saving';
import { useMade } from './use-kept';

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

/** A folha "Chamado de Cthulhu", do jeito que ela é fora do app, ligada à mesa. */
export function ChamadoDeCthulhuSheet(props: Props) {
  const [made, saveMade] = useMade();
  return made ? (
    <Sheet key={props.sheetId} made={made} saveMade={saveMade} {...props} />
  ) : (
    <Opening />
  );
}

function Sheet({
  made,
  saveMade,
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
}: Props & { made: Criado; saveMade: (made: Criado) => void }) {
  const { sheets } = useServices();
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
    (sheet: Ficha, all: Criado) => {
      const next = changesOf(sheet, all);
      if (!next) {
        toast.error('A ficha ficou grande demais', TOO_BIG);
        return;
      }
      memory.keep({ ...latest.current, ...next }, { ficha: sheet, mesa: all });
      for (const [id, value] of changesFrom(latest.current, next)) onChange(id, value);
      latest.current = { ...latest.current, ...next };
      if (!onRename) return;
      const name = sheet.nome.trim();
      if (name && name !== sheetName) onRename(name);
      if (memory.changePicture(sheet.img)) {
        void (async () => {
          if (!sheet.img) return sheets.removePortrait(sheetId);
          const file = pictureOf(sheet.img);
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

  return (
    <>
      <FolhaDeCthulhu
        ponte={{
          nome: sheetName,
          ficha: read?.ficha ?? null,
          daFicha: read?.mesa ?? NADA_CRIADO,
          criado: made,
          aoCriar: saveMade,
          aoMudar: save,
          aoRolar: roll,
          voltar: back,
          ferramentas: tools,
          menu,
          notas: notes,
        }}
      />
      <SheetDock sheetId={sheetId} />
    </>
  );
}
