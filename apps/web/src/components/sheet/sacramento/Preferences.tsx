import type { SheetValues } from '@tabula/domain';
import { useState } from 'react';
import { useDraft } from '../use-draft';
import type { Changes } from './character';
import { useSac } from './context';
import { Guide } from './Guide';
import { art, LETTERS, OWN_THEME, themeOf, THEMES, type ThemeChoice } from './look';
import { Labeled, Segments, Window } from './parts';

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { draft, change, blur } = useDraft(value, onChange, 120);
  return (
    <Labeled label={label}>
      <input
        type="color"
        value={draft}
        onChange={(event) => change(event.target.value)}
        onBlur={blur}
      />
    </Labeled>
  );
}

/** O tema, as cores próprias, os dados e o caminho para o guia. */
export function Preferences({
  values,
  apply,
  clear,
}: {
  values: SheetValues;
  apply: (label: string, changes: Changes) => void;
  clear: () => void;
}) {
  const { open, ask } = useSac();
  // A janela guarda o que mudou: os valores dela são os de quando abriu.
  const [theme, setTheme] = useState(() => themeOf(values));
  const [physical, setPhysical] = useState(values.rola_na_mesa === true);
  const pick = (next: ThemeChoice) => {
    setTheme(next);
    apply(
      'Tema',
      next.id === OWN_THEME
        ? {
            tema: next.id,
            tema_cor: next.accent,
            tema_papel: next.paper,
            tema_fundo: next.background,
            tema_letra: next.letters,
          }
        : { tema: next.id },
    );
  };
  const own = theme.id === OWN_THEME;
  return (
    <Window title="Tema e guia" width={560}>
      <div className="grid gap-4">
        <button type="button" className="bt cmp" onClick={() => open(<Guide />)}>
          Abrir o guia de criação
        </button>
        <div className="tms">
          {THEMES.map(([id, name, accent, , paper, letters]) => (
            <button
              key={id}
              type="button"
              className={theme.id === id ? 'on' : ''}
              aria-pressed={theme.id === id}
              style={{ backgroundImage: `url(${art(`f-${id}`)})` }}
              onClick={() => pick({ id, accent, paper, letters, background: id })}
            >
              <span>{name}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`bt ${own ? 'on' : ''}`}
          aria-pressed={own}
          onClick={() => pick({ ...theme, id: OWN_THEME })}
        >
          Montar o meu tema
        </button>
        {own && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <ColorInput
                label="Cor de destaque"
                value={theme.accent}
                onChange={(accent) => pick({ ...theme, accent })}
              />
              <ColorInput
                label="Cor do papel"
                value={theme.paper}
                onChange={(paper) => pick({ ...theme, paper })}
              />
            </div>
            <Segments
              label="Paisagem"
              value={theme.background}
              options={THEMES.map(([id, name]) => [id, name] as const)}
              onChange={(background) => pick({ ...theme, background })}
            />
            <Segments
              label="Letras do título"
              value={theme.letters}
              options={LETTERS.map(([id, name]) => [id, name] as const)}
              onChange={(letters) => pick({ ...theme, letters })}
            />
          </>
        )}
        <div>
          <Segments
            label="Dados"
            value={physical ? 'mesa' : 'folha'}
            options={[
              ['folha', 'Rolar na folha'],
              ['mesa', 'Rolar na mesa'],
            ]}
            onChange={(next) => {
              setPhysical(next === 'mesa');
              apply('Dados', { rola_na_mesa: next === 'mesa' });
            }}
          />
          <p className="mu mt-1">Na mesa, com dado de verdade, os números param de rolar.</p>
        </div>
        <button
          type="button"
          className="lk justify-self-start"
          onClick={() =>
            void ask({
              title: 'Limpar a ficha?',
              message:
                'Volta tudo ao começo, menos o nome, o retrato, o tema e as suas criações. Dá para desfazer logo depois.',
              confirm: 'Limpar',
            }).then((yes) => {
              if (yes) clear();
            })
          }
        >
          Limpar ficha
        </button>
      </div>
    </Window>
  );
}
