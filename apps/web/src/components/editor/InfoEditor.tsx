import {
  ACCENT_LABELS,
  bumpVersion,
  HEADING_FONT_LABELS,
  HEADING_FONTS,
  type HeadingFont,
  SHEET_STYLE_LABELS,
  SHEET_STYLES,
  type SheetStyle,
  SYSTEM_ACCENTS,
  type SystemAccent,
  type SystemTemplate,
  type VersionBump,
} from '@tabula/domain';
import { ImageIcon } from 'lucide-react';
import { useId, useRef } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { SystemIcon } from '@/components/SystemIcon';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DiceEditor } from './DiceEditor';
import type { ApplyChange } from './use-template-editor';

type Apply = ApplyChange;

const NO_INITIATIVE = '__sem-iniciativa__';

const LICENSES = ['CC-BY-4.0', 'CC-BY-SA-4.0', 'CC0-1.0', 'OGL-1.0a', 'ORC', 'MIT'];

/** Atualiza uma propriedade opcional, removendo-a quando fica vazia. */
function setOptional<
  K extends 'description' | 'author' | 'license' | 'language' | 'checkDice' | 'initiative',
>(template: SystemTemplate, key: K, value: string): SystemTemplate {
  const { [key]: _, ...rest } = template;
  return (value ? { ...rest, [key]: value } : rest) as SystemTemplate;
}

/** Preenchimento de cada cor de destaque no escuro (o mesmo de `[data-destaque]` no index.css), para a amostra. */
const ACCENT_FILL: Record<SystemAccent, string> = {
  cobalto: '#4a6cc0',
  violeta: '#8259c2',
  magenta: '#b8487f',
  vermelho: '#c43f33',
  laranja: '#c8662e',
  ambar: '#c79a2e',
  verde: '#3f9b5c',
  ciano: '#4a9fc4',
};

/** Ícone do sistema: escolher uma imagem (reduzida a 128 px) ou tirar. */
function IconPicker({ template, apply }: { template: SystemTemplate; apply: Apply }) {
  const { editor } = useServices();
  const input = useRef<HTMLInputElement>(null);
  const choose = async (file: File | undefined) => {
    if (!file) return;
    const icon = await editor.makeIcon(file);
    if (input.current) input.current.value = '';
    if (!icon.ok) {
      toast.error('Não foi possível usar a imagem', { description: icon.error.message });
      return;
    }
    apply((t) => ({ ...t, icon: icon.value }), 'ícone');
  };
  return (
    <div className="flex items-center gap-3">
      <SystemIcon icon={template.icon} name={template.name} className="size-14 text-2xl" />
      <div className="space-y-1">
        <p className="text-sm font-medium">Ícone</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Imagem do ícone"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => void choose(event.target.files?.[0])}
          />
          <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()}>
            <ImageIcon /> {template.icon ? 'Trocar' : 'Escolher imagem'}
          </Button>
          {template.icon && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                apply((t) => {
                  const { icon: _icon, ...rest } = t;
                  return rest;
                }, 'ícone')
              }
            >
              Remover
            </Button>
          )}
        </div>
        <p className="text-muted-foreground text-xs">
          Aparece nas listas de sistemas, fichas e campanhas. Sem ícone, vale a inicial do nome.
        </p>
      </div>
    </div>
  );
}

export function InfoEditor({
  template,
  apply,
  idEditable,
  savedVersion,
}: {
  template: SystemTemplate;
  apply: Apply;
  /** Só sistemas nunca salvos podem trocar de identificador (fichas dependem dele). */
  idEditable: boolean;
  savedVersion: string | undefined;
}) {
  const base = useId();
  const bump = (kind: VersionBump) =>
    apply((t) => ({ ...t, version: bumpVersion(savedVersion ?? t.version, kind) }));

  return (
    <div className="space-y-4">
      <IconPicker template={template} apply={apply} />
      <div className="space-y-1.5">
        <Label htmlFor={`${base}-cor`}>Cor de destaque</Label>
        <Select
          value={template.accent ?? 'cobalto'}
          onValueChange={(value) =>
            apply((t) => {
              const { accent: _accent, ...rest } = t;
              return value === 'cobalto' ? rest : { ...rest, accent: value as SystemAccent };
            }, 'cor')
          }
        >
          <SelectTrigger id={`${base}-cor`} className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SYSTEM_ACCENTS.map((accent) => (
              <SelectItem key={accent} value={accent}>
                <span
                  className="size-3 rounded-[2px]"
                  style={{ background: ACCENT_FILL[accent] }}
                  aria-hidden
                />
                {ACCENT_LABELS[accent]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-muted-foreground text-xs">
          Botões, abas e destaques da ficha e da campanha deste sistema.
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${base}-fonte`}>Fonte dos títulos</Label>
        <Select
          value={template.headingFont ?? 'condensada'}
          onValueChange={(value) =>
            apply((t) => {
              const { headingFont: _font, ...rest } = t;
              return value === 'condensada' ? rest : { ...rest, headingFont: value as HeadingFont };
            }, 'fonte')
          }
        >
          <SelectTrigger id={`${base}-fonte`} className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {HEADING_FONTS.map((font) => (
              <SelectItem key={font} value={font}>
                {HEADING_FONT_LABELS[font]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-muted-foreground text-xs">
          Com a cor, dá a cara do sistema à ficha e à campanha, como na ficha impressa dele.
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${base}-estilo`}>Sigilo da ficha</Label>
        <Select
          value={template.style ?? 'liso'}
          onValueChange={(value) =>
            apply((t) => {
              const { style: _style, ...rest } = t;
              return value === 'liso' ? rest : { ...rest, style: value as SheetStyle };
            }, 'estilo')
          }
        >
          <SelectTrigger id={`${base}-estilo`} className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(['liso', ...SHEET_STYLES] as const).map((style) => (
              <SelectItem key={style} value={style}>
                {SHEET_STYLE_LABELS[style]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-muted-foreground text-xs">
          O desenho em marca d'água no painel da personagem, conforme o tipo de jogo. Os painéis são
          os mesmos em todos os sistemas.
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <Checkbox
          className="mt-0.5"
          checked={template.lowerIsBetter === true}
          onCheckedChange={(checked) =>
            apply((t) => {
              const { lowerIsBetter: _lower, ...rest } = t;
              return checked === true ? { ...rest, lowerIsBetter: true } : rest;
            }, 'menor')
          }
        />
        <span>
          Nos testes, o menor resultado é o melhor
          <span className="text-muted-foreground block text-xs">
            Para rolar abaixo do valor (ex.: 1d100): a vantagem fica com o menor dado e o crítico é
            o 1.
          </span>
        </span>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${base}-nome`}>Nome do sistema</Label>
          <Input
            id={`${base}-nome`}
            value={template.name}
            maxLength={100}
            onChange={(event) => apply((t) => ({ ...t, name: event.target.value }), 'nome')}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${base}-autor`}>Autor</Label>
          <Input
            id={`${base}-autor`}
            value={template.author ?? ''}
            maxLength={100}
            onChange={(event) =>
              apply((t) => setOptional(t, 'author', event.target.value), 'autor')
            }
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${base}-descricao`}>Descrição</Label>
        <Textarea
          id={`${base}-descricao`}
          rows={3}
          maxLength={2000}
          value={template.description ?? ''}
          onChange={(event) =>
            apply((t) => setOptional(t, 'description', event.target.value), 'descricao')
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${base}-licenca`}>Licença</Label>
          <Input
            id={`${base}-licenca`}
            list={`${base}-licencas`}
            value={template.license ?? ''}
            maxLength={100}
            placeholder="Necessária para publicar"
            onChange={(event) =>
              apply((t) => setOptional(t, 'license', event.target.value), 'licenca')
            }
          />
          <datalist id={`${base}-licencas`}>
            {LICENSES.map((license) => (
              <option key={license} value={license} />
            ))}
          </datalist>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${base}-etiquetas`}>Etiquetas (separadas por vírgula)</Label>
          <Input
            id={`${base}-etiquetas`}
            value={template.tags?.join(', ') ?? ''}
            placeholder="fantasia, horror…"
            onChange={(event) =>
              apply((t) => {
                const tags = event.target.value
                  .split(',')
                  .map((tag) => tag.trim())
                  .filter(Boolean)
                  .slice(0, 10);
                const { tags: _, ...rest } = t;
                return tags.length > 0 ? { ...rest, tags } : rest;
              }, 'etiquetas')
            }
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${base}-dado`}>Dado dos testes</Label>
        <Input
          id={`${base}-dado`}
          value={template.checkDice ?? ''}
          maxLength={20}
          placeholder="1d20"
          className="w-40 font-mono"
          onChange={(event) =>
            apply((t) => setOptional(t, 'checkDice', event.target.value.trim()), 'dado')
          }
        />
        <p className="text-muted-foreground text-xs">
          Rolado com os modificadores (campos calculados com sinal). Ex.: 1d20, 2d12, 3d6, 1d100.
        </p>
      </div>

      <DiceEditor template={template} apply={apply} />

      <div className="space-y-1.5">
        <Label htmlFor={`${base}-iniciativa`}>Iniciativa</Label>
        <Select
          value={template.initiative ?? NO_INITIATIVE}
          onValueChange={(value) =>
            apply(
              (t) => setOptional(t, 'initiative', value === NO_INITIATIVE ? '' : value),
              'iniciativa',
            )
          }
        >
          <SelectTrigger id={`${base}-iniciativa`} className="w-full sm:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_INITIATIVE}>— (o Mestre digita as iniciativas)</SelectItem>
            {template.fields
              .filter((field) => field.type === 'number' || field.type === 'computed')
              .map((field) => (
                <SelectItem key={field.id} value={field.id}>
                  {field.label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <p className="text-muted-foreground text-xs">
          Campo somado ao dado dos testes quando o jogador rola a iniciativa no combate.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${base}-id`}>Identificador</Label>
          <Input
            id={`${base}-id`}
            value={template.id}
            readOnly={!idEditable}
            maxLength={64}
            className="font-mono"
            onChange={(event) => apply((t) => ({ ...t, id: event.target.value }), 'id')}
          />
          <p className="text-muted-foreground text-xs">
            {idEditable
              ? 'Único entre os sistemas. Não pode mudar depois de salvo.'
              : 'Fichas e campanhas dependem dele; não pode mudar.'}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Versão</Label>
          <p className="font-mono text-sm">{template.version}</p>
          {savedVersion ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => bump('minor')}>
                Novidades ({bumpVersion(savedVersion, 'minor')})
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => bump('major')}>
                Mudança grande ({bumpVersion(savedVersion, 'major')})
              </Button>
            </div>
          ) : null}
          <p className="text-muted-foreground text-xs">
            Ao salvar uma alteração, a versão de correção aumenta sozinha. Use "Mudança grande"
            quando campos forem removidos ou mudarem de sentido: quem usa o sistema confirma a
            atualização das fichas.
          </p>
        </div>
      </div>
    </div>
  );
}
