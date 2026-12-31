import {
  PORTRAIT_LARGE_SIDE,
  type CompiledTemplate,
  type DerivedValues,
  type FieldValue,
  type Portrait,
  type SheetValues,
} from '@tabula/domain';
import type { Ficha } from '@tabula/segunda-ordem';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useBoarding } from '../use-boarding';
import { changesFrom, savedSheet, SHEET_MAX, splitSheet, type Changes } from '../saved-sheet';
import { fromFields } from './character';
import { convertCharacter } from './convert';
import type { Kit } from './kit';
import { SheetMemory } from './memory';
import { Opening } from '../Opening';
import { pictureOf } from '../picture';
import { useKit, useTableRolls } from './use-kit';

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

/** A folha "Segunda Ordem", do jeito que ela é fora do app, ligada à mesa. */
export function SegundaOrdemSheet(props: Props) {
  const kit = useKit(props.sheetId);
  const owner = props.onRename !== undefined;
  useBoarding(
    owner ? props.campaignId : undefined,
    props.sheetName,
    typeof props.values.ocupacao === 'string' ? props.values.ocupacao : '',
  );
  useTableRolls(kit, {
    // O Mestre rolando pela ficha do jogador: o registro mostra de quem é o teste.
    prefix: owner ? '' : `${props.sheetName}: `,
    ...(props.campaignId !== undefined && { campaignId: props.campaignId }),
  });
  return kit ? <Sheet key={props.sheetId} kit={kit} {...props} /> : <Opening />;
}

function Sheet({
  kit,
  sheetId,
  sheetName,
  onRename,
  portrait,
  compiled,
  values,
  onChange,
  notes,
  back,
  tools,
  menu,
}: Props & { kit: Kit }) {
  const { sheets } = useServices();
  const [memory] = useState(() => new SheetMemory(kit));
  const latest = useRef(values);
  useEffect(() => {
    latest.current = values;
  }, [values]);
  const read = memory.read(values, portrait?.src ?? '', () =>
    fromFields(compiled, values, sheetName),
  );

  const save = useCallback(
    (sheet: Ficha) => {
      const saved = kit.emTexto(sheet, savedSheet(latest.current));
      if (saved.length > SHEET_MAX) {
        toast.error('A ficha ficou grande demais', {
          description: 'Tire fotos de itens ou de relações. A última mudança não foi guardada.',
        });
        return;
      }
      const next: Changes = { ...convertCharacter(sheet).values, ...splitSheet(saved) };
      memory.keep({ ...latest.current, ...next }, sheet);
      for (const [id, value] of changesFrom(latest.current, next)) onChange(id, value);
      latest.current = { ...latest.current, ...next };
      if (!onRename) return;
      const name = sheet.nome.trim();
      if (name && name !== sheetName) onRename(name);
      if (memory.changePicture(sheet.img.u)) {
        void (async () => {
          if (!sheet.img.u) return sheets.removePortrait(sheetId);
          const file = pictureOf(sheet.img.u);
          if (!file) return;
          const result = await sheets.setPortrait(sheetId, file, PORTRAIT_LARGE_SIDE);
          if (!result.ok) {
            toast.error('Não foi possível guardar a imagem', { description: result.error.message });
          }
        })().catch((error: unknown) => console.error('Falha ao guardar o retrato', error));
      }
    },
    [kit, memory, onChange, onRename, sheetName, sheets, sheetId],
  );

  return (
    <div className="so2">
      <kit.SegundaOrdem
        ponte={{
          modo: 'ficha',
          nome: sheetName,
          ficha: read,
          aoMudar: save,
          voltar: back,
          ferramentas: tools,
          menu,
          notas: notes,
        }}
      />
    </div>
  );
}
