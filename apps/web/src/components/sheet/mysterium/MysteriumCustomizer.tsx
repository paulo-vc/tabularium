import type { FieldValue } from '@tabula/domain';
import { PaletteIcon, RotateCcwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { UmbralSigil } from './MysteriumGlyphs';
import {
  MYSTERIUM_SWATCHES,
  MYSTERIUM_THEMES,
  type MysteriumBandStyle,
  type MysteriumDieFinish,
  type MysteriumFrameStyle,
  type MysteriumPortraitStyle,
  type MysteriumThemeGroup,
} from './themes';

const GROUPS: readonly { group: MysteriumThemeGroup; label: string }[] = [
  { group: 'Elemento', label: 'Elementos do Umbral' },
  { group: 'Cenário', label: 'Cenários' },
  { group: 'Básico', label: 'Básicos' },
];

export function MysteriumCustomizer({
  themeId,
  customColor,
  effectiveAccent,
  bandStyle,
  frameStyle,
  portraitStyle,
  dieFinish,
  onChange,
}: {
  themeId: string;
  customColor: string;
  effectiveAccent: string;
  bandStyle: MysteriumBandStyle;
  frameStyle: MysteriumFrameStyle;
  portraitStyle: MysteriumPortraitStyle;
  dieFinish: MysteriumDieFinish;
  onChange: (fieldId: string, value: FieldValue) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" aria-label="Tema" className="h-8 gap-1.5">
          <PaletteIcon className="size-3.5" style={{ color: effectiveAccent }} />
          <span className="max-sm:hidden">Tema</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        className="bg-popover border-border max-h-[min(calc(100dvh-10rem),36rem)] w-[min(24rem,calc(100vw-1rem))] space-y-4 overflow-y-auto border p-4 shadow-2xl"
      >
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-heading text-sm font-semibold tracking-wider uppercase">
              Temas da ficha
            </span>
            {customColor && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 gap-1 px-2 text-xs"
                onClick={() => onChange('cor_tema', '')}
              >
                <RotateCcwIcon className="size-3" /> Cor do tema
              </Button>
            )}
          </div>
          {GROUPS.map(({ group, label }) => (
            <div key={group} className="space-y-1.5">
              <p className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
                {label}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {MYSTERIUM_THEMES.filter((t) => t.group === group).map((theme) => {
                  const active = theme.id === themeId;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        onChange('tema', theme.id);
                        if (customColor) onChange('cor_tema', '');
                      }}
                      className={cn(
                        'bg-card hover:bg-secondary/70 flex min-w-0 items-center gap-2 rounded border px-2 py-1.5 text-left text-xs transition-colors',
                        active ? 'border-foreground bg-secondary font-semibold' : 'border-border',
                      )}
                    >
                      {theme.element ? (
                        <span
                          className="grid size-4 shrink-0 place-items-center"
                          style={{ color: theme.accent }}
                        >
                          <UmbralSigil element={theme.element} size={14} />
                        </span>
                      ) : (
                        <span
                          aria-hidden
                          className="size-3.5 shrink-0 rounded-full ring-1 ring-white/20"
                          style={{ background: theme.accent }}
                        />
                      )}
                      <span className="truncate">{theme.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t pt-3">
          <Label htmlFor="m-custom-color" className="text-xs tracking-wide uppercase">
            Cor de destaque
          </Label>
          <div className="flex items-center gap-2">
            <input
              id="m-custom-color"
              type="color"
              value={effectiveAccent}
              onChange={(event) => onChange('cor_tema', event.target.value)}
              className="border-border bg-background h-8 w-10 shrink-0 cursor-pointer rounded border p-0.5"
            />
            <div className="flex flex-wrap gap-1.5">
              {MYSTERIUM_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Cor ${swatch}`}
                  onClick={() => onChange('cor_tema', swatch)}
                  className={cn(
                    'size-6 rounded border transition-transform hover:scale-110',
                    effectiveAccent.toLowerCase() === swatch.toLowerCase()
                      ? 'border-foreground ring-foreground/40 ring-1'
                      : 'border-black/40',
                  )}
                  style={{ background: swatch }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t pt-3">
          <div className="space-y-1">
            <Label className="text-[11px] tracking-wide uppercase">Faixas</Label>
            <Select value={bandStyle} onValueChange={(v) => onChange('estilo_faixa', v)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Automático</SelectItem>
                <SelectItem value="skew">Inclinada</SelectItem>
                <SelectItem value="reta">Reta</SelectItem>
                <SelectItem value="ornada">Ornamentada</SelectItem>
                <SelectItem value="pincel">Pincelada</SelectItem>
                <SelectItem value="etiqueta">Etiqueta [ … ]</SelectItem>
                <SelectItem value="tech">Tech (recorte)</SelectItem>
                <SelectItem value="glitch">Glitch</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] tracking-wide uppercase">Moldura</Label>
            <Select value={frameStyle} onValueChange={(v) => onChange('moldura', v)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dupla">Dupla</SelectItem>
                <SelectItem value="simples">Simples</SelectItem>
                <SelectItem value="nenhuma">Sem moldura</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] tracking-wide uppercase">Retrato</Label>
            <Select value={portraitStyle} onValueChange={(v) => onChange('estilo_retrato', v)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="moldura">Com moldura</SelectItem>
                <SelectItem value="livre">Sem moldura (PNG)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] tracking-wide uppercase">Dados</Label>
            <Select value={dieFinish} onValueChange={(v) => onChange('acabamento_dado', v)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Automático</SelectItem>
                <SelectItem value="gema">Gema (facetado)</SelectItem>
                <SelectItem value="metal">Metal (polido)</SelectItem>
                <SelectItem value="neon">Neon (brilho)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
