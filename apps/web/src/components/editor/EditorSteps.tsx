import type { SystemTemplate } from '@tabula/domain';
import { CheckIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const KEY = 'tabula:editor-etapas';

function hidden(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

type Tab = 'estrutura' | 'informacoes' | 'previa';

/**
 * O caminho de quem cria um sistema, no topo do editor: cada etapa se marca sozinha conforme
 * o sistema avança, e leva à aba certa. Some ao fechar (e não volta neste aparelho).
 */
export function EditorSteps({
  template,
  saved,
  onGo,
}: {
  template: SystemTemplate;
  /** Já foi salvo alguma vez (a versão instalada existe). */
  saved: boolean;
  onGo: (tab: Tab) => void;
}) {
  const [closed, setClosed] = useState(hidden);
  if (closed) return null;

  const sections = template.layouts.full.filter((node) => node.kind === 'section').length;
  const steps: { title: string; detail: string; done: boolean; tab: Tab }[] = [
    {
      title: 'Nome e dado',
      detail: 'Na aba Informações: nome, dado dos testes e dados próprios, se houver.',
      done: template.name.trim() !== '' && template.checkDice !== undefined,
      tab: 'informacoes',
    },
    {
      title: 'Campos',
      detail: 'Na aba Estrutura: atributos, recursos, listas e fórmulas.',
      done: template.fields.length >= 3,
      tab: 'estrutura',
    },
    {
      title: 'Seções',
      detail: 'Agrupe os campos em seções (e abas, se a ficha for grande).',
      done: sections >= 2,
      tab: 'estrutura',
    },
    {
      title: 'Prévia e salvar',
      detail: 'Confira a ficha na prévia e salve: o sistema fica pronto para usar.',
      done: saved,
      tab: 'previa',
    },
  ];

  // A etapa atual é a primeira que falta; ela leva a marca "agora".
  const current = steps.findIndex((step) => !step.done);
  return (
    <nav aria-label="Etapas do sistema" className="bg-card rounded-xl border px-3 py-2.5">
      <div className="flex items-center gap-2">
        <ol className="flex flex-1 flex-wrap items-center gap-x-1 gap-y-2">
          {steps.map((step, index) => {
            const now = index === current;
            return (
              <li key={step.title} className="flex items-center gap-1">
                {index > 0 && <span aria-hidden className="bg-border hidden h-px w-6 sm:block" />}
                <button
                  type="button"
                  title={step.detail}
                  className="hover:bg-secondary/60 flex items-center gap-2 rounded-sm px-1.5 py-1 text-left"
                  onClick={() => onGo(step.tab)}
                >
                  {/* Selo hexagonal: cheio quando feito, com traço quando é a vez, apagado depois. */}
                  <span
                    className={cn(
                      'selo-hex grid size-7 shrink-0 place-items-center',
                      step.done || now ? 'bg-foreground' : 'bg-border',
                    )}
                  >
                    <span
                      className={cn(
                        'selo-hex grid size-[1.375rem] place-items-center font-mono text-xs',
                        step.done
                          ? 'bg-foreground text-background'
                          : now
                            ? 'bg-card text-foreground'
                            : 'bg-card text-muted-foreground',
                      )}
                    >
                      {step.done ? <CheckIcon className="size-3.5" /> : index + 1}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'text-sm',
                      now ? 'text-foreground font-semibold' : 'text-muted-foreground',
                    )}
                  >
                    {step.title}
                    <span className="sr-only">{step.done ? ' (feito)' : ''}</span>
                  </span>
                  {now && (
                    <span className="border-foreground/40 rounded-sm border px-1 text-[0.625rem] font-semibold tracking-[0.1em] uppercase">
                      agora
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <Button
          size="icon"
          variant="ghost"
          className="size-7 shrink-0"
          aria-label="Fechar as etapas"
          onClick={() => {
            setClosed(true);
            try {
              localStorage.setItem(KEY, '1');
            } catch {
              // sem armazenamento: só fecha agora
            }
          }}
        >
          <XIcon />
        </Button>
      </div>
    </nav>
  );
}
