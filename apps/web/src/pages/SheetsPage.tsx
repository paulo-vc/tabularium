import { useLiveQuery } from 'dexie-react-hooks';
import { FileUpIcon, PlusIcon, ScrollTextIcon, SearchIcon, SparklesIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { BackupReminder } from '@/components/BackupSection';
import { NewSheetDialog } from '@/components/NewSheetDialog';
import { SheetCard, useSheetAtTable } from '@/components/SheetCard';
import { useImport } from '@/components/use-import';
import { systemTheme } from '@/components/use-system-accent';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

/** Cria a ficha de exemplo e a abre. */
export function ExampleButton() {
  const { sheets } = useServices();
  const [, navigate] = useLocation();
  return (
    <Button
      variant="link"
      onClick={() =>
        void sheets.createExample().then((sheet) => sheet && navigate(`/fichas/${sheet.id}`))
      }
    >
      <SparklesIcon /> Ver uma ficha de exemplo
    </Button>
  );
}

type Order = 'recentes' | 'nome';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Lista de fichas: busca, filtro por sistema, ordenação e a grade de cards. */
export function SheetsPage() {
  const { catalog, sheetRepository, campaignRepository } = useServices();
  const sheets = useLiveQuery(() => sheetRepository.list(), [sheetRepository]);
  const campaigns = useLiveQuery(() => campaignRepository.list(), [campaignRepository]);
  const templates = useLiveQuery(() => catalog.list(), [catalog]);
  const importFile = useImport();
  const atTable = useSheetAtTable();
  const [query, setQuery] = useState('');
  const [system, setSystem] = useState<string | null>(null);
  const [order, setOrder] = useState<Order>('recentes');

  const templateOf = (id: string) => templates?.find((t) => t.id === id);
  const campaignOf = (sheetId: string) =>
    campaigns?.find((c) => c.members.some((member) => member.sheetId === sheetId));

  // Sistemas que têm fichas, com a contagem, na ordem do catálogo.
  const systems = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sheet of sheets ?? [])
      counts.set(sheet.templateRef.id, (counts.get(sheet.templateRef.id) ?? 0) + 1);
    return [...counts].map(([id, count]) => ({ id, count }));
  }, [sheets]);

  const shown = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('pt-BR');
    const list = (sheets ?? []).filter(
      (sheet) =>
        (system === null || sheet.templateRef.id === system) &&
        (term === '' || sheet.name.toLocaleLowerCase('pt-BR').includes(term)),
    );
    return order === 'nome'
      ? [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      : [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [sheets, query, system, order]);

  const chip = (active: boolean) =>
    cn(
      'flex h-8 items-center gap-2 rounded-sm border px-3 text-sm transition-colors',
      active
        ? 'border-foreground/40 bg-secondary text-foreground font-medium'
        : 'text-muted-foreground hover:text-foreground',
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          {sheets && sheets.length > 0 && (
            <p className="text-muted-foreground text-sm">
              {plural(sheets.length, 'ficha', 'fichas')} ·{' '}
              {plural(systems.length, 'sistema', 'sistemas')}
            </p>
          )}
          <h1 className="text-2xl">Fichas</h1>
        </div>
        {sheets && sheets.length > 0 && (
          <label className="relative w-full sm:w-64">
            <span className="sr-only">Buscar ficha</span>
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nome"
              className="pl-8"
            />
          </label>
        )}
        <div className="flex gap-2">
          <Button variant="outline" onClick={importFile}>
            <FileUpIcon /> Importar
          </Button>
          <NewSheetDialog />
        </div>
      </div>

      <BackupReminder />

      {sheets?.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <ScrollTextIcon className="text-muted-foreground size-10" />
          <p className="text-muted-foreground">Nenhuma ficha ainda.</p>
          <ExampleButton />
        </div>
      )}

      {sheets && sheets.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Filtrar por sistema" className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={system === null}
                className={chip(system === null)}
                onClick={() => setSystem(null)}
              >
                Todas <span className="font-mono text-xs">{sheets.length}</span>
              </button>
              {systems.map(({ id, count }) => {
                const template = templateOf(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={system === id}
                    className={chip(system === id)}
                    onClick={() => setSystem(system === id ? null : id)}
                    {...systemTheme(template)}
                  >
                    <span
                      aria-hidden
                      className="selo-hex size-3 shrink-0 bg-(--sistema,var(--traco))"
                    />
                    {template?.name ?? id} <span className="font-mono text-xs">{count}</span>
                  </button>
                );
              })}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Ordenar por</span>
              <Select value={order} onValueChange={(value) => setOrder(value as Order)}>
                <SelectTrigger size="sm" aria-label="Ordenar por" className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recentes">Mais recentes</SelectItem>
                  <SelectItem value="nome">Nome</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {shown.length === 0 && (
            <p className="text-muted-foreground py-8 text-center text-sm">
              Nenhuma ficha encontrada.
            </p>
          )}

          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-5">
            {shown.map((sheet, index) => (
              <li key={sheet.id}>
                <SheetCard
                  sheet={sheet}
                  template={templateOf(sheet.templateRef.id)}
                  campaign={campaignOf(sheet.id)}
                  atTable={atTable === sheet.id}
                  position={index}
                />
              </li>
            ))}
            <li>
              <NewSheetDialog
                trigger={
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground hover:border-foreground/40 flex h-full min-h-36 w-full flex-col items-center justify-center gap-3 border border-dashed transition-colors"
                  >
                    <span className="selo-hex bg-border grid size-11 place-items-center">
                      <span className="selo-hex bg-background grid size-10 place-items-center">
                        <PlusIcon className="size-4" />
                      </span>
                    </span>
                    <span className="font-medium">Nova ficha</span>
                  </button>
                }
              />
            </li>
          </ul>
        </>
      )}
    </div>
  );
}
