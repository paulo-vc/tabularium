import { createContext, useContext, type ReactNode } from 'react';
import type { Feature, Homebrew } from './book';
import { useDnd } from './context';
import { IconButton, Labeled, NumberInput, TextInput, Window } from './parts';

/** O que fazer com o que acabou de ser criado: quem abriu o editor já o escolhe. */
export const SavedContext = createContext<(id: string) => void>(() => undefined);

export const keyOf = (one: { id?: string; name: string }) => one.id ?? one.name;

/** Guarda no lugar do que tinha a mesma chave, ou no fim. */
export const put = <T extends { id?: string; name: string }>(
  list: readonly T[],
  next: T,
  old: T | undefined,
) => {
  const at = old ? list.findIndex((one) => keyOf(one) === keyOf(old)) : -1;
  return at < 0 ? [...list, next] : list.with(at, next);
};

export function EditorWindow({
  title,
  width = 640,
  full = false,
  ready,
  id,
  save,
  children,
}: {
  title: string;
  width?: number;
  full?: boolean;
  ready: boolean;
  /** Como o que está sendo criado se acha depois. */
  id: string;
  save: (now: Homebrew) => Homebrew;
  children: ReactNode;
}) {
  const { setHomebrew, close, say } = useDnd();
  const onSaved = useContext(SavedContext);
  return (
    <Window
      title={title}
      width={width}
      full={full}
      footer={
        <button
          type="button"
          className="b p"
          disabled={!ready}
          onClick={() => {
            setHomebrew(save);
            say('Salvo');
            close();
            onSaved(id);
          }}
        >
          Salvar
        </button>
      }
    >
      {children}
    </Window>
  );
}
export const Toggle = ({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button type="button" className={`b s ${on ? 'sel' : ''}`} aria-pressed={on} onClick={onClick}>
    {children}
  </button>
);
export const toggled = (list: readonly string[], value: string) =>
  list.includes(value) ? list.filter((one) => one !== value) : [...list, value];
/** Os campos daqui só gravam no Salvar: sem espera. */
export const Write = (props: Omit<Parameters<typeof TextInput>[0], 'delay'>) => (
  <TextInput {...props} delay={0} />
);
export const small = { width: 60, textAlign: 'center' } as const;

export function Features({
  value,
  onChange,
  levels = true,
}: {
  value: readonly Feature[];
  onChange: (value: Feature[]) => void;
  levels?: boolean;
}) {
  return (
    <>
      {value.map((feature, index) => {
        const set = (changes: Partial<Feature>) =>
          onChange(value.with(index, { ...feature, ...changes }));
        return (
          <div key={index} className="row grid gap-2 py-3">
            <div className="flex items-end gap-2">
              {levels && (
                <Labeled label="Nível">
                  <NumberInput
                    value={feature.level}
                    min={1}
                    max={20}
                    style={small}
                    onChange={(level) => set({ level })}
                  />
                </Labeled>
              )}
              <Labeled label="Nome" className="flex-1">
                <Write value={feature.name} onChange={(name) => set({ name })} />
              </Labeled>
              <IconButton
                icon="lixo"
                label="Tirar"
                onClick={() => onChange(value.filter((_, at) => at !== index))}
              />
            </div>
            <Labeled label="O que faz">
              <Write area rows={2} value={feature.text} onChange={(text) => set({ text })} />
            </Labeled>
          </div>
        );
      })}
      <button
        type="button"
        className="b s mt-2"
        onClick={() =>
          onChange([...value, { level: value.at(-1)?.level ?? 1, name: '', text: '' }])
        }
      >
        Mais uma habilidade
      </button>
    </>
  );
}
