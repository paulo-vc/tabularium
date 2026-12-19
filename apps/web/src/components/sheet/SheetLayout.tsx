import {
  conditionallyHidden,
  defaultValue,
  type CompiledTemplate,
  type DerivedValues,
  type FieldDef,
  type FieldOf,
  type FieldValue,
  type LayoutNode,
  type ListItem,
  type SheetValues,
} from '@tabula/domain';
import { EyeOffIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useMediaQuery } from '@/components/use-media-query';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CircleSection,
  FieldLine,
  FieldLineHeader,
  isTrainedRow,
  SecondaryValue,
  StatTile,
  type CompactFieldProps,
} from './compact';
import { BonusSection } from './Bonuses';
import { AddItemButton, FieldControl } from './fields';
import { RollModeBar } from './roll-context';

type Columns = 1 | 2 | 3 | 4;
type SectionNode = Extract<LayoutNode, { kind: 'section' }>;

// Classes literais (o Tailwind só gera classes que aparecem inteiras no código-fonte).
// Telas pequenas usam menos colunas que o template define.
const GRID: Record<Columns, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
};

/** Blocos compactos cabem mais por linha, inclusive no celular. */
const TILE_GRID: Record<Columns, string> = {
  1: 'grid-cols-2 sm:grid-cols-3',
  2: 'grid-cols-2 sm:grid-cols-4',
  3: 'grid-cols-3 sm:grid-cols-6',
  4: 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6',
};

/** Colunas efetivas por largura de tela: [base, sm, lg]. */
const EFFECTIVE: Record<Columns, [number, number, number]> = {
  1: [1, 1, 1],
  2: [1, 2, 2],
  3: [1, 2, 3],
  4: [2, 3, 4],
};
const SPAN = [
  ['col-span-1', 'col-span-2', 'col-span-3', 'col-span-4'],
  ['sm:col-span-1', 'sm:col-span-2', 'sm:col-span-3', 'sm:col-span-4'],
  ['lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-4'],
] as const;

/** Ocupa `span` colunas sem nunca passar do número de colunas da tela (evita colunas extras). */
function spanClass(columns: Columns, span: number): string {
  return EFFECTIVE[columns]
    .map((available, breakpoint) => SPAN[breakpoint]?.[Math.min(span, available) - 1])
    .join(' ');
}

const layoutFieldIds = (nodes: readonly LayoutNode[]): string[] =>
  nodes.flatMap((node) =>
    node.kind === 'field'
      ? node.secondary === undefined
        ? [node.fieldId]
        : [node.fieldId, node.secondary]
      : layoutFieldIds(node.children),
  );

const DEFAULT_TAB = 'Ficha';
/** A aba das anotações, igual em todos os sistemas. */
const NOTES_TAB = 'Anotações';

/**
 * Agrupa as seções de primeiro nível em abas. Uma seção sem aba fica na aba da anterior
 * (ou na primeira, "Ficha"). Sistemas sem abas viram uma página só, como antes.
 */
export function groupTabs(nodes: readonly LayoutNode[]): { name: string; nodes: LayoutNode[] }[] {
  const hasTabs = nodes.some((node) => node.kind === 'section' && node.tab);
  if (!hasTabs) return [{ name: DEFAULT_TAB, nodes: [...nodes] }];
  const groups: { name: string; nodes: LayoutNode[] }[] = [];
  let current = DEFAULT_TAB;
  for (const node of nodes) {
    if (node.kind === 'section' && node.tab) current = node.tab;
    let group = groups.find((g) => g.name === current);
    if (!group) {
      group = { name: current, nodes: [] };
      groups.push(group);
    }
    group.nodes.push(node);
  }
  return groups;
}

export interface SheetLayoutProps {
  compiled: CompiledTemplate;
  values: SheetValues;
  derived: DerivedValues;
  onChange: (fieldId: string, value: FieldValue) => void;
  newItemId: () => string;
  /** Campos que não aparecem (ex.: os secretos, na ficha do jogador). */
  hiddenFieldIds?: ReadonlySet<string> | undefined;
  /** Campos destacados como "só o Mestre vê" (na visão do Mestre). */
  secretFieldIds?: ReadonlySet<string> | undefined;
  /** Campos que ficam no painel fixo (`pinnedFieldIds`) e por isso não se repetem aqui. */
  pinnedFieldIds?: ReadonlySet<string> | undefined;
  /**
   * Que parte desenhar: `lateral` (só as seções fixas, para o painel lateral), `principal` (as
   * abas sem as fixas, que estão no painel) ou tudo (sem painel: as fixas acima das abas).
   */
  part?: 'lateral' | 'principal' | undefined;
  /** As anotações da ficha, numa aba própria (ou na que o sistema já chama assim). */
  notes?: ReactNode;
}

export function SheetLayout({
  compiled,
  values,
  derived,
  onChange,
  newItemId,
  hiddenFieldIds,
  secretFieldIds,
  pinnedFieldIds,
  part,
  notes,
}: SheetLayoutProps) {
  const base = useId();
  const [selected, setSelected] = useState(0);
  const roomy = useMediaQuery('(min-width: 40rem)');
  /** No celular, as seções sempre à vista mostram só o essencial; este botão abre o resto. */
  const [sideOpen, setSideOpen] = useState(false);
  /** Seções em linhas (perícias) mostrando só as treinadas, pelo título. */
  const [onlyTrained, setOnlyTrained] = useState<ReadonlySet<string>>(new Set());
  const trained = (cells: readonly CompactFieldProps[]) => isTrainedRow(cells) !== false;
  const linesHaveTraining = (section: SectionNode) =>
    section.children.some((node) => {
      if (node.kind !== 'field') return false;
      const field = compiled.fieldsById.get(node.fieldId);
      return field?.type === 'boolean' || (field?.type === 'select' && !field.multiple);
    });

  // Regra opcional (ex.: Determinação no lugar de PE e Sanidade): some o que ela troca.
  const byCondition = conditionallyHidden(compiled, values);
  const visible = (fieldId: string | undefined): FieldDef | undefined => {
    if (
      fieldId === undefined ||
      hiddenFieldIds?.has(fieldId) ||
      pinnedFieldIds?.has(fieldId) ||
      byCondition.has(fieldId)
    )
      return undefined;
    return compiled.fieldsById.get(fieldId);
  };
  /** Seções sem nada para mostrar (ex.: tudo foi para o painel fixo) não ocupam espaço. */
  const hasContent = (nodes: readonly LayoutNode[]): boolean =>
    nodes.some((node) =>
      node.kind === 'section' ? hasContent(node.children) : visible(node.fieldId) !== undefined,
    );
  /** A seção mostra só uma lista: título e "Adicionar" vão juntos no cabeçalho. */
  const soleList = (section: SectionNode): FieldOf<'list'> | undefined => {
    const shown = section.children.filter(
      (node) => node.kind === 'section' || visible(node.fieldId) !== undefined,
    );
    const only = shown.length === 1 && shown[0]?.kind === 'field' ? shown[0] : undefined;
    const field = only?.kind === 'field' ? visible(only.fieldId) : undefined;
    return field?.type === 'list' && !secretFieldIds?.has(field.id) ? field : undefined;
  };
  const propsOf = (field: FieldDef): CompactFieldProps => ({
    field,
    value: values[field.id],
    derived:
      field.type === 'computed'
        ? derived.computed[field.id]
        : field.type === 'resource'
          ? derived.resourceMax[field.id]
          : undefined,
    onChange: (value) => onChange(field.id, value),
    newItemId,
  });

  /** Seção em blocos compactos (ex.: atributos). */
  const renderTiles = (section: SectionNode) => (
    <div
      className={cn(
        'grid gap-2',
        // No painel lateral, 3 por linha (atributos em 3 + 3) ou 2; em meia página, 3 por linha
        // quando fecham linhas cheias, senão quantos couberem.
        part === 'lateral'
          ? section.children.length % 3 === 0 || section.children.length > 4
            ? 'grid-cols-3'
            : 'grid-cols-2'
          : section.width === 'metade'
            ? section.children.length % 3 === 0
              ? 'grid-cols-3'
              : 'grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))]'
            : TILE_GRID[section.columns],
      )}
    >
      {section.children.map((node, index) => {
        if (node.kind === 'section')
          return hasContent(node.children) ? (
            <div key={index} className="col-span-full">
              {renderSection(node, 1)}
            </div>
          ) : null;
        const field = visible(node.fieldId);
        if (!field) return null;
        // Celular: nas seções sempre à vista, o valor de baixo (o 16 do +3) fica recolhido,
        // para as abas aparecerem sem rolar.
        const slim = !roomy && !part && !sideOpen && sideTitles.includes(section.title);
        const below = visible(node.secondary);
        const secondary = slim ? undefined : below;
        return (
          <StatTile
            key={field.id}
            label={below?.label}
            main={propsOf(field)}
            secondary={secondary ? propsOf(secondary) : undefined}
          />
        );
      })}
    </div>
  );

  /** Seção em círculo (atributos): de 3 a 8 blocos em volta do título; senão, blocos. */
  const renderCircle = (section: SectionNode) => {
    const tiles = section.children.flatMap((node) => {
      if (node.kind !== 'field') return [];
      const field = visible(node.fieldId);
      if (!field) return [];
      const secondary = visible(node.secondary);
      return [{ main: propsOf(field), secondary: secondary ? propsOf(secondary) : undefined }];
    });
    if (tiles.length < 3 || tiles.length > 8 || part === 'lateral') return renderTiles(section);
    // Em tela estreita, valores embaixo de cada bloco (o 16 sob o +3) não cabem no círculo.
    if (!roomy && tiles.some((tile) => tile.secondary)) return renderTiles(section);
    return <CircleSection title={section.title} tiles={tiles} />;
  };

  /** Seção em linhas: cada `columns` campos formam uma linha (ex.: uma perícia). */
  const renderLines = (section: SectionNode) => {
    const rows: CompactFieldProps[][] = [];
    const nested: SectionNode[] = [];
    // As linhas são formadas pela posição no template, contando também os campos que não
    // aparecem (secretos, ou no painel fixo): senão as linhas seguintes se desalinhariam.
    let row: CompactFieldProps[] = [];
    let positions = 0;
    for (const node of section.children) {
      if (node.kind === 'section') {
        nested.push(node);
        continue;
      }
      const field = visible(node.fieldId);
      if (field) row.push(propsOf(field));
      if (++positions === section.columns) {
        if (row.length > 0) rows.push(row);
        row = [];
        positions = 0;
      }
    }
    if (row.length > 0) rows.push(row);
    const shownRows = onlyTrained.has(section.title) ? rows.filter(trained) : rows;
    // Linhas com uma escolha longa (ex.: grau da perícia) não cabem em duas colunas; dado de passo cabe.
    const wide =
      rows[0]?.some((cell) => cell.field.type === 'select' && cell.field.display !== 'dado') ??
      false;
    // Em meia página também não cabem duas colunas: uma só, ocupando a seção.
    const single = wide || section.width === 'metade';
    // Nome da coluna: "Perícia" nas perícias; nas outras (resistências, defesas), "Teste".
    const nameColumn = /per[íi]cia/i.test(section.title) ? 'Perícia' : 'Teste';
    return (
      <div className="space-y-3">
        {rows[0] &&
          (single ? (
            <div className={cn(wide && 'max-w-2xl')}>
              <FieldLineHeader cells={rows[0]} name={nameColumn} />
            </div>
          ) : (
            <div className="sm:grid sm:grid-cols-2 sm:gap-6">
              <FieldLineHeader cells={rows[0]} name={nameColumn} />
              <div className="max-sm:hidden">
                <FieldLineHeader cells={rows[0]} name={nameColumn} />
              </div>
            </div>
          ))}
        <div className={cn(single ? wide && 'max-w-2xl' : 'sm:columns-2 sm:gap-6')}>
          {shownRows.length === 0 && (
            <p className="text-muted-foreground text-sm">Nenhuma treinada ainda.</p>
          )}
          {shownRows.map((cells) => (
            <div key={cells.map((c) => c.field.id).join('-')} className="break-inside-avoid">
              <FieldLine cells={cells} />
            </div>
          ))}
        </div>
        {nested.map((node, index) => (
          <div key={index}>{renderSection(node, 1)}</div>
        ))}
      </div>
    );
  };

  /**
   * Recursos com máximo digitado ainda em 0 (ex.: espaços de magia de quem não conjura): de
   * uma sequência deles, só o primeiro aparece, para preencher; os outros surgem conforme os
   * anteriores ganham valor.
   */
  const emptyRunHidden = (nodes: readonly LayoutNode[]): ReadonlySet<string> => {
    const hidden = new Set<string>();
    let inRun = false;
    for (const node of nodes) {
      const field = node.kind === 'field' ? visible(node.fieldId) : undefined;
      if (node.kind === 'field' && !field) continue;
      const value = field ? (values[field.id] ?? defaultValue(field)) : undefined;
      const empty =
        field?.type === 'resource' &&
        field.max === undefined &&
        typeof value === 'object' &&
        value !== null &&
        'current' in value &&
        value.current === 0 &&
        (value.max ?? 0) === 0;
      if (empty && inRun && field) hidden.add(field.id);
      inRun = empty;
    }
    return hidden;
  };

  const renderGrid = (nodes: readonly LayoutNode[], columns: Columns, depth: number) => {
    const emptyHidden = emptyRunHidden(nodes);
    return (
      // `ficha-linhas`: os campos viram linhas de ficha de papel (ver index.css).
      <div className={cn('ficha-linhas grid gap-x-4 gap-y-3', GRID[columns])}>
        {nodes.map((node, index) => {
          if (node.kind === 'section') {
            return hasContent(node.children) ? (
              <div key={index} className="col-span-full">
                {renderSection(node, depth + 1)}
              </div>
            ) : null;
          }
          const field = visible(node.fieldId);
          if (!field || emptyHidden.has(field.id)) return null;
          const secret = secretFieldIds?.has(field.id) ?? false;
          const isWide = field.type === 'list' || field.type === 'longtext';
          const span = node.span ?? (isWide ? columns : 1);
          const secondary = visible(node.secondary);
          return (
            <div
              key={field.id}
              className={cn(
                'min-w-0',
                spanClass(columns, span),
                secret && 'rounded-md border border-dashed border-violet-500/50 p-2',
              )}
            >
              {secret && (
                <p className="mb-1 flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400">
                  <EyeOffIcon className="size-3" /> Só o Mestre vê
                </p>
              )}
              <FieldControl {...propsOf(field)} />
              {secondary && (
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-muted-foreground text-xs">{secondary.label}</span>
                  <SecondaryValue {...propsOf(secondary)} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  function renderSection(section: SectionNode, depth: number) {
    if (!hasContent(section.children)) return null;
    const list = soleList(section);
    if (list) {
      const items = (values[list.id] ?? defaultValue(list)) as ListItem[];
      const full = list.maxItems !== undefined && items.length >= list.maxItems;
      const add = (
        <AddItemButton
          label={list.label}
          disabled={full}
          onAdd={() => onChange(list.id, [...items, { id: newItemId(), values: {} }])}
        />
      );
      const body = items.length > 0 && <FieldControl {...propsOf(list)} bare />;
      if (depth === 0) {
        return (
          <Card role="group" aria-label={list.label} size={items.length > 0 ? 'default' : 'sm'}>
            <CardHeader className="flex items-center justify-between gap-2">
              <CardTitle>
                <h2>{section.title}</h2>
              </CardTitle>
              {add}
            </CardHeader>
            {body && <CardContent>{body}</CardContent>}
          </Card>
        );
      }
      return (
        <section role="group" aria-label={list.label} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{section.title}</h3>
            {add}
          </div>
          {body}
        </section>
      );
    }
    const content =
      section.display === 'compacto'
        ? renderTiles(section)
        : section.display === 'circulo'
          ? renderCircle(section)
          : section.display === 'linhas'
            ? renderLines(section)
            : renderGrid(section.children, section.columns, depth);
    // Perícias e afins: dá para ver só as treinadas (marcadas, ou com um grau escolhido).
    const filterable = section.display === 'linhas' && linesHaveTraining(section);
    const filtering = onlyTrained.has(section.title);
    if (depth === 0) {
      return (
        <Card>
          <CardHeader className="flex items-center justify-between gap-2">
            <CardTitle>
              <h2>{section.title}</h2>
            </CardTitle>
            {filterable && (
              <Button
                type="button"
                size="sm"
                variant={filtering ? 'secondary' : 'ghost'}
                aria-pressed={filtering}
                className="h-7 text-xs"
                onClick={() =>
                  setOnlyTrained((current) => {
                    const next = new Set(current);
                    if (next.has(section.title)) next.delete(section.title);
                    else next.add(section.title);
                    return next;
                  })
                }
              >
                Só treinadas
              </Button>
            )}
          </CardHeader>
          <CardContent>{content}</CardContent>
        </Card>
      );
    }
    return (
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">{section.title}</h3>
        {content}
      </section>
    );
  }

  const { full: wholeLayout, side: sideTitles = [] } = compiled.template.layouts;
  // Seções sempre à vista (ex.: atributos): saem das abas. Se uma delas abria uma aba, a aba
  // passa para a seção seguinte.
  const sideNodes: SectionNode[] = [];
  const full: LayoutNode[] = [];
  let pendingTab: string | undefined;
  for (const node of wholeLayout) {
    if (node.kind === 'section' && sideTitles.includes(node.title)) {
      sideNodes.push(node);
      pendingTab ??= node.tab;
      continue;
    }
    full.push(
      pendingTab && node.kind === 'section' && !node.tab ? { ...node, tab: pendingTab } : node,
    );
    pendingTab = undefined;
  }
  // A meia página que perdeu o par (ele foi para o painel, ou ficou nas abas) ocupa a largura
  // toda: numa sequência ímpar de meias páginas da mesma aba, a última se estica. Vale para as
  // abas e para as seções fixas desenhadas acima delas.
  if (sideNodes.length > 0) {
    for (const nodes of [full, sideNodes] as LayoutNode[][]) {
      let run: number[] = [];
      const closeRun = () => {
        const last = run.at(-1);
        if (run.length % 2 === 1 && last !== undefined) {
          const { width: _width, ...rest } = nodes[last] as SectionNode;
          nodes[last] = rest;
        }
        run = [];
      };
      nodes.forEach((node, index) => {
        if (node.kind === 'section' && node.tab) closeRun();
        if (node.kind === 'section' && node.width === 'metade') run.push(index);
        else closeRun();
      });
      closeRun();
    }
  }
  // Campos que o template não posicionou no layout continuam acessíveis.
  const shown = new Set(layoutFieldIds(wholeLayout));
  const others = compiled.template.fields.filter(
    (field) => !shown.has(field.id) && !hiddenFieldIds?.has(field.id) && !byCondition.has(field.id),
  );
  // A seção "Bônus e efeitos" fica no fim da aba que o sistema escolheu (`bonusTab`).
  const bonusTab = compiled.template.bonusTab;
  // Uma aba que ficou sem nada (o campo dela virou anotação) não aparece.
  const tabs = groupTabs(full).filter(
    (tab, _, all) => all.length === 1 || tab.name === bonusTab || hasContent(tab.nodes),
  );
  if (others.length > 0) {
    tabs.at(-1)?.nodes.push({
      kind: 'section',
      title: 'Outros campos',
      columns: 2,
      children: others.map((field) => ({ kind: 'field', fieldId: field.id })),
    });
  }
  if (notes && !tabs.some((tab) => tab.name === NOTES_TAB)) {
    tabs.push({ name: NOTES_TAB, nodes: [] });
  }
  const active = Math.min(selected, tabs.length - 1);

  const renderTop = (nodes: readonly LayoutNode[]) =>
    nodes
      .filter((node) => hasContent([node]))
      .map((node, index) =>
        node.kind === 'section' ? (
          // Meia página: lado a lado com a seção vizinha em telas largas, como na ficha de papel.
          <div
            key={`${node.title}-${index}`}
            className={cn('min-w-0', node.width !== 'metade' && 'lg:col-span-2')}
          >
            {renderSection(node, 0)}
          </div>
        ) : (
          <div key={node.fieldId} className="min-w-0 lg:col-span-2">
            {renderGrid([node], 1, 0)}
          </div>
        ),
      );

  // Vantagem e desvantagem: no painel fixo, quando há um; senão, junto das abas.
  const rollModeHere = (pinnedFieldIds?.size ?? 0) === 0;

  const withBonuses = (name: string | undefined) =>
    bonusTab !== undefined && (tabs.length === 1 || name === bonusTab) ? (
      <div className="min-w-0 lg:col-span-2">
        <BonusSection />
      </div>
    ) : null;

  // Só o painel lateral: as seções fixas, uma embaixo da outra.
  if (part === 'lateral') {
    if (sideNodes.length === 0) return null;
    return (
      <div className="ficha ficha-moldura space-y-4" aria-label="Sempre à vista">
        {sideNodes
          .filter((node) => hasContent([node]))
          .map((node) => (
            <div key={node.title}>{renderSection(node, 0)}</div>
          ))}
      </div>
    );
  }
  // Sem painel lateral (tela menor), as seções fixas ficam acima das abas.
  const fixedAbove =
    part !== 'principal' && sideNodes.length > 0 ? (
      <div className="ficha ficha-moldura grid items-start gap-4 lg:grid-cols-2">
        {renderTop(sideNodes)}
        {!roomy &&
          sideNodes.some((node) =>
            node.children.some((child) => child.kind === 'field' && visible(child.secondary)),
          ) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground -mt-2 justify-self-center"
              aria-expanded={sideOpen}
              onClick={() => setSideOpen((open) => !open)}
            >
              {sideOpen ? 'Recolher valores' : 'Editar valores'}
            </Button>
          )}
      </div>
    ) : null;

  if (tabs.length === 1) {
    return (
      <div className="ficha grid items-start gap-4 lg:grid-cols-2">
        {fixedAbove && <div className="lg:col-span-2">{fixedAbove}</div>}
        {rollModeHere && <RollModeBar className="justify-self-end lg:col-span-2" />}
        {renderTop(tabs[0]?.nodes ?? [])}
        {withBonuses(tabs[0]?.name)}
      </div>
    );
  }

  return (
    <div className="ficha space-y-4">
      {fixedAbove}
      <div className="flex flex-wrap-reverse items-end gap-x-2 gap-y-1 border-b">
        <div
          role="tablist"
          aria-label="Partes da ficha"
          className="-mb-px flex min-w-0 flex-1 gap-1 overflow-x-auto overflow-y-hidden"
          onKeyDown={(event) => {
            // Setas trocam de aba (padrão de abas acessíveis).
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
            const next =
              (active + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            setSelected(next);
            document.getElementById(`${base}-aba-${next}`)?.focus();
          }}
        >
          {tabs.map((tab, index) => (
            <button
              key={tab.name}
              id={`${base}-aba-${index}`}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-controls={`${base}-painel`}
              tabIndex={index === active ? 0 : -1}
              className={cn(
                '-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap',
                index === active
                  ? 'border-primary text-foreground'
                  : 'text-muted-foreground hover:text-foreground border-transparent',
              )}
              onClick={() => setSelected(index)}
            >
              {tab.name}
            </button>
          ))}
        </div>
        {rollModeHere && <RollModeBar className="mb-1 ml-auto" />}
      </div>
      <div
        id={`${base}-painel`}
        role="tabpanel"
        aria-labelledby={`${base}-aba-${active}`}
        // A chave por aba refaz o painel: o conteúdo entra com uma transição curta.
        key={active}
        className="aba-entra grid items-start gap-4 lg:grid-cols-2"
      >
        {renderTop(tabs[active]?.nodes ?? [])}
        {withBonuses(tabs[active]?.name)}
        {notes && tabs[active]?.name === NOTES_TAB && (
          <div className="min-w-0 lg:col-span-2">{notes}</div>
        )}
      </div>
    </div>
  );
}
