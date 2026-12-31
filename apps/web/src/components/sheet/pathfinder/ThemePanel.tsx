import type { SheetValues } from '@tabula/domain';
import { useId, type CSSProperties, type ReactNode } from 'react';
import { useDraft } from '../use-draft';
import {
  ACCENTS,
  contrast,
  CUSTOM,
  customTheme,
  FONTS,
  GROUNDS,
  hasCustom,
  LIFE_COLORS,
  paletteOf,
  RADII,
  saveTheme,
  SIDES,
  styleOf,
  THEME_COLORS,
  themeOf,
  THEMES,
  workshopOf,
  type Theme,
  type Workshop,
} from './look';
import type { Changes } from './rules';
import { setTextSize, TEXT_SIZES, useTextSize } from './use-text-size';

const Sample = ({ theme }: { theme: Theme }) => (
  <span className="tsw" style={{ ...styleOf(theme), background: theme.bg }}>
    <i style={{ background: theme.side }} />
    <span style={{ background: theme.panel, color: theme.ink, fontFamily: 'var(--font-display)' }}>
      Aa
      <i style={{ background: theme.accent }} />
    </span>
  </span>
);
function ColorInput({
  label,
  value,
  hideLabel = false,
  onChange,
}: {
  label: string;
  value: string;
  hideLabel?: boolean;
  onChange: (value: string) => void;
}) {
  // O seletor de cor avisa a cada pixel arrastado: só a pausa grava.
  const draft = useDraft(value, onChange, 200);
  return (
    <label title={label}>
      <input
        type="color"
        aria-label={label}
        value={draft.draft}
        onBlur={draft.blur}
        onChange={(event) => draft.change(event.target.value)}
      />
      {!hideLabel && label}
    </label>
  );
}
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="ofi" role="group" aria-label={label}>
    <span>{label}</span>
    <div>{children}</div>
  </div>
);
const Swatches = ({
  list,
  value,
  onChange,
}: {
  list: readonly (readonly [color: string, name: string])[];
  value: string;
  onChange: (color: string) => void;
}) => (
  <>
    {list.map(([color, name]) => (
      <button
        key={name}
        type="button"
        className="sw"
        title={name}
        aria-label={name}
        aria-pressed={value === color}
        style={{ background: color } as CSSProperties}
        onClick={() => onChange(color)}
      />
    ))}
  </>
);

/** As cores da folha: os temas prontos e a oficina do tema próprio. */
export function ThemePanel({
  values,
  apply,
  onClose,
}: {
  values: SheetValues;
  apply: (changes: Changes) => void;
  onClose: () => void;
}) {
  const textSize = useTextSize();
  const now = themeOf(values);
  const custom = hasCustom(values) ? customTheme(values) : { ...now, id: CUSTOM };
  const shop = workshopOf(values);
  const toneId = useId();
  const save = (changes: Partial<Theme>, next: Workshop = shop) =>
    apply({ tema: CUSTOM, cor: saveTheme({ ...custom, ...changes }, next) });
  const build = (changes: Partial<Workshop>) => {
    const next = { ...shop, ...changes };
    save(paletteOf(next), next);
  };
  const tone = useDraft(shop.tone, (value) => build({ tone: value }), 150);
  const hard =
    contrast(custom.ink, custom.panel) < 4.5 ||
    contrast(custom.dim, custom.panel) < 3 ||
    contrast(custom.accent, custom.panel) < 3;
  return (
    <section className="thm" aria-label="Cores da ficha">
      <div className="h2row">
        <h2 className="h2">Cores da ficha</h2>
        <button type="button" className="lnk" onClick={onClose}>
          Fechar
        </button>
      </div>
      <div className="oficina">
        <Row label="Tamanho do texto">
          {TEXT_SIZES.map(([size, name]) => (
            <button
              key={size}
              type="button"
              className="chip"
              aria-pressed={textSize === size}
              onClick={() => setTextSize(size)}
            >
              {name}
            </button>
          ))}
        </Row>
      </div>
      <div className="tg">
        {THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            aria-pressed={now.id === theme.id}
            onClick={() => apply({ tema: theme.id, ...(!hasCustom(values) && { cor: '' }) })}
          >
            <Sample theme={theme} />
            <b>{theme.name}</b>
          </button>
        ))}
        <button type="button" aria-pressed={now.id === CUSTOM} onClick={() => save({})}>
          <Sample theme={custom} />
          <b>Personalizado</b>
        </button>
      </div>
      {now.id === CUSTOM && (
        <div className="oficina">
          <Row label="Fundo">
            {GROUNDS.map(([name, hue, sat]) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-pressed={shop.hue === hue && shop.sat === sat}
                onClick={() => build({ hue, sat })}
              >
                {name}
              </button>
            ))}
          </Row>
          <div className="ofi">
            <label htmlFor={toneId}>Claridade</label>
            <input
              id={toneId}
              type="range"
              min={2}
              max={24}
              value={tone.draft}
              onBlur={tone.blur}
              onChange={(event) => tone.change(Number(event.target.value))}
            />
          </div>
          <Row label="Destaque">
            <Swatches list={ACCENTS} value={shop.accent} onChange={(accent) => build({ accent })} />
            <ColorInput
              hideLabel
              label="Outra cor de destaque"
              value={shop.accent}
              onChange={(accent) => build({ accent })}
            />
          </Row>
          <Row label="Coluna da vida">
            {SIDES.map(([name, side]) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-pressed={shop.side === side}
                onClick={() => build({ side })}
              >
                {name}
              </button>
            ))}
          </Row>
          <Row label="Barra de vida">
            <Swatches list={LIFE_COLORS} value={custom.hp} onChange={(hp) => save({ hp })} />
          </Row>
          <label className="ofi">
            <span>Letras dos títulos</span>
            <select
              value={custom.font}
              onChange={(event) => save({ font: event.target.value as Theme['font'] })}
            >
              {FONTS.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <Row label="Cantos">
            {RADII.map(([radius, name]) => (
              <button
                key={radius}
                type="button"
                className="chip"
                aria-pressed={custom.radius === radius}
                onClick={() => save({ radius })}
              >
                {name}
              </button>
            ))}
          </Row>
          <details>
            <summary className="lnk">Ajuste fino, cor por cor</summary>
            <div className="ajuste">
              {THEME_COLORS.map(([id, label]) => (
                <ColorInput
                  key={id}
                  label={label}
                  value={custom[id]}
                  onChange={(color) => save({ [id]: color })}
                />
              ))}
            </div>
          </details>
          {hard && (
            <p className="miss" role="status">
              O texto está perto demais da cor do fundo: vai ficar difícil de ler.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
