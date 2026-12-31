import { useState, type ReactNode } from 'react';
import { AbilityChooser, AbilityPoints } from './Abilities';
import { ATTRIBUTES, BACKGROUNDS } from './book';
import { BackgroundList, BackgroundPoints } from './Combat';
import { useSac } from './context';
import { Labeled, Paper, TextInput, Window } from './parts';
import { TrailPicker } from './Person';
import { ARCHETYPES } from './rules';
import { Attributes, PointsLeft } from './Who';

const STEPS = [
  'Quem é',
  'Atributos',
  'Antecedentes',
  'Habilidades',
  'Redenção',
  'Prontos para a estrada',
] as const;

/** A criação passo a passo. Cada passo já grava: dá para sair e voltar quando quiser. */
export function Guide() {
  const { character, sheet, library, name, rename, update, close, go, newId } = useSac();
  const [step, setStep] = useState(0);
  const pages: readonly ReactNode[] = [
    <div key="quem" className="grid gap-3">
      <Labeled label="Nome">
        <TextInput
          aria-label="Nome do personagem"
          value={name}
          readOnly={!rename}
          maxLength={80}
          onChange={(value) => rename?.(value)}
        />
      </Labeled>
      <Labeled label="Quem é, numa frase">
        <TextInput
          aria-label="Quem é, numa frase"
          placeholder="Ex-soldado que virou caçador de recompensa"
          value={character.concept}
          onChange={(value) =>
            update('campo conceito', (now) => {
              now.concept = value;
            })
          }
        />
      </Labeled>
      <h3 className="mt-2">Com pressa? Comece de um tipo pronto</h3>
      <p className="mu">
        Ele distribui os pontos e escolhe duas habilidades. Depois mude o que quiser nos próximos
        passos.
      </p>
      <div className="trs !mt-0">
        {ARCHETYPES.map((one) => {
          const on =
            one.attributes.every((value, at) => value === character.attributes[at]) &&
            one.backgrounds.every((value, at) => value === character.backgrounds[at]);
          return (
            <button
              key={one.id}
              type="button"
              className={on ? 'on' : ''}
              aria-pressed={on}
              onClick={() =>
                update(one.name, (now) => {
                  now.attributes = [...one.attributes];
                  now.backgrounds = [...one.backgrounds];
                  now.abilities = one.abilities.map((ref) => ({ id: newId(), ref }));
                  now.concept ||= one.name;
                })
              }
            >
              <b>{one.name}</b>
              <span>{one.text}</span>
              <span>
                {ATTRIBUTES.flatMap((label, at) =>
                  one.attributes[at] ? [`${label} ${one.attributes[at]}`] : [],
                ).join(', ')}
              </span>
            </button>
          );
        })}
      </div>
    </div>,
    <div key="atributos">
      <p className="mb-2">
        Quatro pontos para dividir. Todo mundo já começa com 6 de Vida, 1 Ação, 1 Movimento e Defesa
        5.
      </p>
      <Paper dark>
        <Attributes />
        <div className="lvr">
          <PointsLeft points={sheet.points.attributes} />
        </div>
      </Paper>
    </div>,
    <div key="antecedentes" className="mei !pb-0">
      <p className="mb-2">
        No que ele é bom. São 4 pontos, mais os do Intelecto, e no máximo 2 em cada no nível 1. O
        teste é 1d6 mais os pontos.
      </p>
      <p className="mb-2">
        <BackgroundPoints />
      </p>
      <BackgroundList />
    </div>,
    <div key="habilidades">
      <p className="mb-2">Duas para começar. O que não existe no livro, dá para criar aqui.</p>
      <AbilityPoints />
      <div className="mt-2">
        <AbilityChooser />
      </div>
    </div>,
    <div key="redencao">
      <TrailPicker />
    </div>,
    <div key="fim" className="grid gap-3">
      <p>
        {name || 'Seu personagem'} sai com {sheet.lifeMax} de Vida, {sheet.actions}{' '}
        {sheet.actions > 1 ? 'Ações' : 'Ação'}, {sheet.moves}{' '}
        {sheet.moves > 1 ? 'Movimentos' : 'Movimento'} e Rs {character.money} no bolso.
      </p>
      <p className="mu">
        {[
          BACKGROUNDS.flatMap(([label], at) =>
            character.backgrounds[at] ? [`${label} ${character.backgrounds[at]}`] : [],
          ).join(', '),
          character.abilities.flatMap(({ ref }) => library.ability(ref)?.name ?? []).join(', '),
          character.trail && `Redenção: ${character.trail.name || 'própria'}`,
        ]
          .filter(Boolean)
          .join('. ')}
      </p>
      <p>Falta gastar os réis: a loja abre num livro, com a primeira arma na segunda página.</p>
      <button type="button" className="bt cmp" onClick={() => go('catalogo')}>
        Ir à loja
      </button>
    </div>,
  ];
  const last = step === STEPS.length - 1;
  return (
    <Window
      title="Criar personagem"
      width={860}
      full
      footer={
        <>
          <button
            type="button"
            className="bt"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            Voltar
          </button>
          <button
            type="button"
            className="bt cmp ml-auto"
            onClick={() => (last ? close() : setStep(step + 1))}
          >
            {last ? 'Terminar' : 'Continuar'}
          </button>
        </>
      }
    >
      <nav className="chips !mt-0" aria-label="Passos">
        {STEPS.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`bt ${index === step ? 'on' : ''}`}
            aria-current={index === step ? 'step' : undefined}
            onClick={() => setStep(index)}
          >
            {index + 1}. {label}
          </button>
        ))}
      </nav>
      {pages[step]}
    </Window>
  );
}
