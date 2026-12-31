import { AllyList } from '../Allies';
import { NEW_ALLY, type AllyGives } from '../ally';
import { SKILLS } from './book';
import type { StoryField } from './character';
import { useDnd } from './context';
import { TextInput, Section } from './parts';
import { StoryInput } from './SheetTab';

const FACTS = [
  ['jogador', 'Jogador'],
  ['alinhamento', 'Alinhamento'],
  ['idade', 'Idade'],
  ['altura', 'Altura'],
  ['peso', 'Peso'],
  ['olhos', 'Olhos'],
  ['pele', 'Pele'],
  ['cabelo', 'Cabelo'],
  ['fe', 'Fé'],
  ['campanha', 'Campanha'],
] as const;
const TEXTS: readonly (readonly [StoryField, string, number])[] = [
  ['aparencia', 'Aparência', 3],
  ['historia', 'História', 8],
  ['aliados', 'Contatos e organizações', 4],
  ['inimigos', 'Inimigos e dívidas', 3],
  ['tesouro', 'Tesouros e segredos', 3],
  ['anotacoes', 'Anotações da campanha', 10],
];

/** Os mesmos números que se ajustam à mão. */
const ALLY_GIVES: AllyGives = [
  ['Perícias', SKILLS.map(({ id, name }) => [`pericia_${id}`, name] as const)],
  [
    'Números',
    [
      ['iniciativa', 'Iniciativa'],
      ['ataque', 'Ataques'],
      ['resistencias', 'Resistências'],
      ['ca', 'CA'],
      ['cd', 'CD de magia'],
      ['pv', 'PV máximos'],
      ['deslocamento', 'Deslocamento (m)'],
    ],
  ],
];

export function StoryTab() {
  const { character, update, notes, newId } = useDnd();
  return (
    <div className="grid gap-6">
      <Section title="Quem é">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {FACTS.map(([id, label]) => (
            <StoryInput key={id} id={id} label={label} />
          ))}
        </div>
      </Section>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {TEXTS.map(([id, title, rows]) => (
          <Section key={id} title={title}>
            <TextInput
              area
              rows={rows}
              aria-label={title}
              value={character.story[id]}
              onChange={(value) =>
                update(`campo ${id}`, (now) => {
                  now.story[id] = value;
                })
              }
            />
          </Section>
        ))}
      </div>
      <Section title="Aliados">
        <AllyList
          allies={character.allies}
          gives={ALLY_GIVES}
          button={(on) => (on ? 'b s p' : 'b s')}
          onAdd={() =>
            update('Aliado', (now) => {
              now.allies.push({ ...NEW_ALLY, id: newId() });
            })
          }
          onChange={(id, changes) =>
            update(`campo aliado ${id}`, (now) => {
              const ally = now.allies.find((one) => one.id === id);
              if (ally) Object.assign(ally, changes);
            })
          }
          onRemove={(id) =>
            update('Remover aliado', (now) => {
              now.allies = now.allies.filter((one) => one.id !== id);
            })
          }
        />
      </Section>
      {notes && <Section title="Diário">{notes}</Section>}
    </div>
  );
}
