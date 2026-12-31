import type { ListItem, SheetValues } from '@tabula/domain';
import type { ReactNode } from 'react';
import { formatNumber } from '../format';
import { ChoiceList, Shell, type ChoiceActions } from './dialogs';
import { guideOf, poolsAt, stepsOf, type Step } from './guide';
import { kitFor } from './kit';
import {
  AttributeChoices,
  FeatChoices,
  LevelGainsList,
  RaiseChoice,
  SkillChoices,
  type FeatSlot,
} from './level-parts';
import type { Look } from './look';
import { ByHand, type Choice } from './ProgressionView';
import {
  classOf,
  itemFlag,
  itemNumber,
  itemText,
  levelOf,
  listOf,
  slotsOf,
  textOf,
  type Changes,
} from './rules';

export type Screen =
  | Choice
  | 'atributos'
  | 'pericias'
  | 'talentos'
  | 'magias'
  | 'equipamento'
  | 'pronto'
  | `nivel-${number}`;

const SCREENS: Record<Exclude<Screen, `nivel-${number}`>, readonly [string, string, string]> = {
  ancestralidade: [
    'Ancestralidade',
    'De que povo ele é?',
    'Dá a vida inicial, o tamanho, a velocidade e alguns atributos.',
  ],
  heranca: ['Herança', 'E a herança?', 'A linhagem dentro do povo. Dá um traço pequeno a mais.'],
  antecedente: [
    'Antecedente',
    'O que ele fazia antes?',
    'Dá dois aumentos de atributo, uma perícia, um saber e um talento.',
  ],
  classe: ['Classe', 'O que ele faz numa aventura?', 'É a escolha que mais muda o jeito de jogar.'],
  caminho: ['Caminho', 'Qual o caminho dele?', 'Cada um muda o jeito de jogar a classe.'],
  atributos: [
    'Atributos',
    'No que ele é bom?',
    'Cada aumento soma 1. O atributo principal da classe é o mais importante.',
  ],
  pericias: ['Perícias', 'O que ele sabe fazer?', 'As acesas já vêm da classe e do antecedente.'],
  talentos: ['Talentos', 'Os primeiros talentos', 'Toque num para escolher de uma lista.'],
  magias: ['Magias', 'Que magias ele conhece?', 'Dá para trocar depois, na aba Magias.'],
  equipamento: [
    'Equipamento',
    'O que ele leva?',
    'Todo personagem começa com 15 peças de ouro para gastar.',
  ],
  pronto: ['Pronto', 'Está pronto', 'O que faltar pode ser escolhido depois, sem pressa.'],
};
/** A tela em que se resolve cada passo que falta. */
export const screenOf = (step: Step): Screen =>
  step.level > 1 ? `nivel-${step.level}` : step.id === 'talento' ? 'talentos' : (step.id as Screen);
export const levelOfScreen = (screen: Screen) =>
  screen.startsWith('nivel-') ? Number(screen.slice(6)) : 0;
/** As telas da criação que valem para esta ficha, em ordem. */
export function screensOf(values: SheetValues, saves: boolean): Screen[] {
  const entry = classOf(values);
  return [
    'ancestralidade',
    'heranca',
    'antecedente',
    'classe',
    ...(entry?.subclasse ? ['caminho'] : []),
    ...(saves ? ['atributos', 'pericias'] : []),
    'talentos',
    ...(entry?.magia ? ['magias'] : []),
    'equipamento',
    'pronto',
  ] as Screen[];
}

export interface GuideActions {
  apply: (changes: Changes) => void;
  goTo: (screen: Screen) => void;
  onFeat: (slot: FeatSlot) => void;
  onEditFeat: (item: ListItem) => void;
  onSpell: (rank: number) => void;
  onRemove: (list: 'magias', id: string) => void;
  onKit: () => void;
  onPicker: (kind: 'arma' | 'armadura' | 'item') => void;
  onRename?: ((next: string) => void) | undefined;
  onClose: () => void;
  onFinish: () => void;
}

const showStep = (step: HTMLElement | null) => {
  const row = step?.parentElement;
  if (row) row.scrollLeft = step.offsetLeft - row.offsetLeft - 40;
};

/** O guia: uma pergunta por tela, do zero até pronto, ou o que muda num nível novo. */
export function GuideDialog({
  theme,
  screen,
  values,
  saves,
  name,
  choices,
  actions,
}: {
  theme: Look;
  screen: Screen;
  values: SheetValues;
  /** O sistema da mesa tem onde guardar as escolhas. */
  saves: boolean;
  name: string;
  choices: ChoiceActions;
  actions: GuideActions;
}) {
  const { apply, goTo, onClose } = actions;
  const steps = stepsOf(values).filter(
    ({ id }) => saves || !['atributos', 'pericias', 'pericia'].includes(id),
  );
  const missing = new Set(steps.filter(({ done }) => !done).map(screenOf));
  /** O que depende da classe só conta como feito depois dela. */
  const done = (one: Screen) => !missing.has(one) && steps.some((step) => screenOf(step) === one);
  const at = levelOfScreen(screen);
  const entry = classOf(values);

  if (at > 0) {
    const next = [...missing].find((one) => one !== screen);
    const left = missing.has(screen);
    return (
      <Shell
        theme={theme}
        title={`Nível ${at}`}
        aside={
          left
            ? 'O que falta escolher está marcado. O resto já entrou na ficha.'
            : 'Tudo certo neste nível. Os números da ficha já subiram.'
        }
        wide
        onClose={onClose}
      >
        <LevelGainsList values={values} at={at} />
        {saves && <AttributeChoices values={values} at={at} apply={apply} />}
        {saves && <RaiseChoice values={values} at={at} apply={apply} />}
        <FeatChoices
          values={values}
          at={at}
          onFeat={actions.onFeat}
          onEditFeat={actions.onEditFeat}
        />
        <div className="linha pf-rodape justify-between">
          <span />
          {next ? (
            <button type="button" className="btn main" onClick={() => goTo(next)}>
              Continuar
            </button>
          ) : (
            <button type="button" className="btn main" onClick={onClose}>
              {left ? 'Escolher depois' : 'Pronto'}
            </button>
          )}
        </div>
      </Shell>
    );
  }

  const screens = screensOf(values, saves);
  const index = Math.max(0, screens.indexOf(screen));
  const before = screens[index - 1];
  const after = screens[index + 1];
  const [, title, help] = SCREENS[screen as keyof typeof SCREENS];
  const needsClass = (content: ReactNode) =>
    entry ? (
      content
    ) : (
      <p className="mut">
        Esta parte depende da classe.{' '}
        <button type="button" className="lnk" onClick={() => goTo('classe')}>
          Escolher a classe
        </button>
      </p>
    );
  const content = () => {
    switch (screen) {
      case 'atributos':
        return guideOf(values).from > 0 ? (
          <ByHand values={values} apply={apply} />
        ) : poolsAt(values, guideOf(values), 1).length > 0 ? (
          <AttributeChoices values={values} at={1} apply={apply} />
        ) : null;
      case 'pericias':
        return needsClass(
          guideOf(values).from > 0 ? (
            <ByHand values={values} apply={apply} />
          ) : (
            <SkillChoices values={values} apply={apply} />
          ),
        );
      case 'talentos':
        return needsClass(
          <>
            <FeatChoices
              values={values}
              at={1}
              onFeat={actions.onFeat}
              onEditFeat={actions.onEditFeat}
            />
            <LevelGainsList values={values} at={1} />
          </>,
        );
      case 'magias':
        return <FirstSpells values={values} actions={actions} />;
      case 'equipamento':
        return <FirstGear values={values} actions={actions} done={!missing.has('equipamento')} />;
      case 'pronto':
        return (
          <>
            {actions.onRename && (
              <label className="campo">
                Nome do personagem
                <input
                  maxLength={200}
                  defaultValue={name}
                  onBlur={(event) =>
                    event.target.value.trim() && actions.onRename?.(event.target.value.trim())
                  }
                />
              </label>
            )}
            {missing.size > 0 ? (
              <div>
                <h3 className="h3">Ainda falta</h3>
                <div className="chips">
                  {[...missing].map((one) => (
                    <button key={one} type="button" onClick={() => goTo(one)}>
                      {levelOfScreen(one) > 0
                        ? `Nível ${levelOfScreen(one)}`
                        : SCREENS[one as keyof typeof SCREENS][0]}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p>
                Nada falta. Na aba <b>Combate</b> os golpes já rolam com os números certos.
              </p>
            )}
          </>
        );
      default:
        return (
          <ChoiceList key={screen} what={screen as Choice} values={values} actions={choices} />
        );
    }
  };
  return (
    <Shell theme={theme} title={title} aside={help} wide onClose={onClose}>
      <nav className="trilha" aria-label="Passos do guia">
        {screens.map((one) => (
          <button
            key={one}
            type="button"
            aria-current={one === screen ? 'step' : undefined}
            data-feito={done(one)}
            // Na tela estreita, o passo atual fica à vista.
            ref={one === screen ? showStep : undefined}
            onClick={() => goTo(one)}
          >
            {SCREENS[one as keyof typeof SCREENS][0]}
          </button>
        ))}
      </nav>
      {content()}
      <div className="linha pf-rodape justify-between">
        {before ? (
          <button type="button" className="btn" onClick={() => goTo(before)}>
            Voltar
          </button>
        ) : (
          <button type="button" className="lnk" onClick={onClose}>
            Fazer à mão
          </button>
        )}
        {after ? (
          <button type="button" className="btn main" onClick={() => goTo(after)}>
            {done(screen) ? 'Continuar' : 'Pular'}
          </button>
        ) : (
          <button type="button" className="btn main" onClick={actions.onFinish}>
            Ir para a ficha
          </button>
        )}
      </div>
    </Shell>
  );
}

function FirstSpells({ values, actions }: { values: SheetValues; actions: GuideActions }) {
  const spells = listOf(values, 'magias').filter((spell) => !itemFlag(spell, 'foco'));
  const top = levelOf(values) === 1 ? 1 : 0;
  const daily = slotsOf(values).find(({ rank }) => rank === 1)?.max ?? 0;
  const parts = [
    [0, 'Truques', 'Não gastam nada e podem ser usados à vontade. O comum é ter 5.', 'Pôr truques'],
    [
      1,
      'Magias de 1º círculo',
      `Gastam espaço: são ${daily} por dia. Escolha ao menos ${Math.max(2, daily)}.`,
      'Pôr magias',
    ],
  ] as const;
  return (
    <>
      {parts.map(([rank, title, text, label]) => {
        const list = spells.filter((spell) => itemNumber(spell, 'nivel') === rank);
        return (
          <div key={rank}>
            <div className="linha mb-1 justify-between">
              <h3 className="h3 m-0">
                {title}
                <small>{list.length}</small>
              </h3>
              <button
                type="button"
                className={list.length === 0 ? 'btn main' : 'btn'}
                onClick={() => actions.onSpell(rank)}
              >
                {label}
              </button>
            </div>
            <p className="mut">{text}</p>
            <div className="chips mt-2">
              {list.map((spell) => (
                <button
                  key={spell.id}
                  type="button"
                  aria-label={`Tirar ${itemText(spell, 'nome')}`}
                  onClick={() => actions.onRemove('magias', spell.id)}
                >
                  {itemText(spell, 'nome')} ×
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {top === 0 && <p className="mut">As dos círculos maiores ficam na aba Magias.</p>}
    </>
  );
}

function FirstGear({
  values,
  actions,
  done,
}: {
  values: SheetValues;
  actions: GuideActions;
  done: boolean;
}) {
  const kit = kitFor(values);
  const carried = [
    ...listOf(values, 'ataques')
      .map((item) => itemText(item, 'nome'))
      .filter((name) => name !== 'Punho'),
    textOf(values, 'armadura'),
    ...listOf(values, 'equipamento').map((item) => itemText(item, 'nome')),
  ].filter(Boolean);
  return (
    <>
      {done ? (
        <p>
          Já leva: <b>{carried.join(', ')}</b>.
        </p>
      ) : (
        <div className="kit">
          <div>
            <b>Kit pronto{entry(values)}</b>
            <p className="mut">{[...kit.weapons, ...kit.armor, ...kit.gear].join(', ')}</p>
          </div>
          <button type="button" className="btn main" onClick={actions.onKit}>
            Pegar o kit
          </button>
        </div>
      )}
      <div className="linha">
        <span className="mut">{done ? 'Pôr mais:' : 'Ou escolha um por um:'}</span>
        <button type="button" className="btn" onClick={() => actions.onPicker('arma')}>
          Arma
        </button>
        <button type="button" className="btn" onClick={() => actions.onPicker('armadura')}>
          Armadura
        </button>
        <button type="button" className="btn" onClick={() => actions.onPicker('item')}>
          Item
        </button>
      </div>
    </>
  );
}
const entry = (values: SheetValues) => {
  const name = classOf(values)?.nome;
  return name ? ` para ${name}` : '';
};

/** Quanto falta, em palavras, para o cartão da ficha. */
export const summaryOf = (steps: readonly Step[]) => {
  const names = [...new Set(steps.map(({ label }) => label.toLowerCase()))];
  const rest = names.length - 3;
  return `Falta ${names.slice(0, 3).join(', ')}${rest > 0 ? ` e mais ${formatNumber(rest)}` : ''}.`;
};
