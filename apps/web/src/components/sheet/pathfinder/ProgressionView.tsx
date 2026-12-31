import type { ListItem, SheetValues } from '@tabula/domain';
import { useState } from 'react';
import { formatNumber } from '../format';
import { guideOf, restartBoosts, stepsOf, withGuide } from './guide';
import { Icon } from './icons';
import {
  AttributeChoices,
  FeatChoices,
  LevelGainsList,
  RaiseChoice,
  SkillChoices,
  type FeatSlot,
} from './level-parts';
import { Section, Slot } from './parts';
import {
  ancestryOf,
  attributeName,
  backgroundOf,
  classOf,
  levelOf,
  skillName,
  textOf,
  type Changes,
} from './rules';

export type Choice = 'ancestralidade' | 'heranca' | 'antecedente' | 'classe' | 'caminho';

/** Todas as escolhas do personagem, nível por nível. O guia leva a cada uma; aqui se vê o todo. */
export function ProgressionView({
  values,
  saves,
  apply,
  onChoose,
  onFeat,
  onEditFeat,
  onLevel,
}: {
  values: SheetValues;
  /** O sistema da mesa tem onde guardar as escolhas (versão 1.12 em diante). */
  saves: boolean;
  apply: (changes: Changes) => void;
  onChoose: (what: Choice) => void;
  onFeat: (slot: FeatSlot) => void;
  onEditFeat: (item: ListItem | null, level: number) => void;
  onLevel: (level: number) => void;
}) {
  const guide = guideOf(values);
  const level = levelOf(values);
  const entry = classOf(values);
  const [plan, setPlan] = useState(false);
  const [toggled, setToggled] = useState<Record<number, boolean>>({});
  const pending = stepsOf(values, guide).filter(
    ({ id, done }) =>
      !done &&
      (saves || !['atributos', 'pericias', 'pericia'].includes(id)) &&
      id !== 'magias' &&
      id !== 'equipamento',
  );
  const ancestry = ancestryOf(values);
  const background = backgroundOf(values);

  const renderLevel = (at: number) => {
    const future = at > level;
    const missing = pending.filter((step) => step.level === at).length;
    const open = toggled[at] ?? (missing > 0 || at === level);
    return (
      <section key={at} className={`plv${future ? ' fut' : ''}`} aria-label={`Nível ${at}`}>
        <button
          type="button"
          className="plh"
          aria-expanded={open}
          onClick={() => setToggled({ ...toggled, [at]: !open })}
        >
          <b>Nível {at}</b>
          {future ? (
            <span className="mut">planejado</span>
          ) : missing > 0 ? (
            <span className="miss">falta escolher {missing}</span>
          ) : (
            <span className="mut">completo</span>
          )}
          <Icon name={open ? 'fechar' : 'abrir'} size={16} />
        </button>
        {open && (
          <div className="plb">
            {saves && <AttributeChoices values={values} at={at} apply={apply} />}
            {at === 1 && saves && <SkillChoices values={values} apply={apply} />}
            {saves && <RaiseChoice values={values} at={at} apply={apply} planned={future} />}
            <FeatChoices
              values={values}
              at={at}
              onFeat={onFeat}
              onEditFeat={(item) => onEditFeat(item, at)}
            />
            <LevelGainsList values={values} at={at} />
          </div>
        )}
      </section>
    );
  };

  const last = plan ? Math.min(20, level + 5) : level;
  return (
    <div className="pilha">
      <Section title="Quem ele é">
        <div className="grade2">
          <Slot
            icon="ancestralidade"
            label="Ancestralidade"
            value={textOf(values, 'ancestralidade')}
            text={
              ancestry &&
              `${ancestry.pv} PV, ${formatNumber(ancestry.deslocamento)} m, ${ancestry.sentidos.toLowerCase()}`
            }
            onClick={() => onChoose('ancestralidade')}
          />
          <Slot
            icon="ancestralidade"
            label="Herança"
            value={textOf(values, 'heranca')}
            onClick={() => onChoose('heranca')}
          />
          <Slot
            icon="antecedente"
            label="Antecedente"
            value={textOf(values, 'formacao')}
            text={
              background &&
              [skillName(background.pericia), background.saber, background.talento]
                .filter(Boolean)
                .join(', ')
            }
            onClick={() => onChoose('antecedente')}
          />
          <Slot
            icon="classe"
            label="Classe"
            value={textOf(values, 'classe')}
            text={
              entry &&
              `${entry.pv} PV por nível, atributo-chave ${entry.chave.map(attributeName).join(' ou ')}`
            }
            onClick={() => onChoose('classe')}
          />
          {(entry?.subclasse || textOf(values, 'subclasse')) && (
            <Slot
              icon="classe"
              label={entry?.subclasse?.rotulo ?? 'Caminho da classe'}
              value={textOf(values, 'subclasse')}
              onClick={() => onChoose('caminho')}
            />
          )}
        </div>
      </Section>

      {!saves && (
        <p className="mut">
          Atributos e perícias nível por nível pedem o sistema Pathfinder 1.12 ou mais novo. Até
          atualizar, mude-os na aba Ficha.
        </p>
      )}
      {saves && guide.from > 0 && <ByHand values={values} apply={apply} />}

      <div className="h2row">
        <h2 className="h2">Níveis</h2>
        <label className="ckl">
          <input
            type="checkbox"
            checked={plan}
            onChange={(event) => setPlan(event.target.checked)}
          />
          Planejar os próximos
        </label>
        {saves && (
          <label className="ckl">
            <input
              type="checkbox"
              checked={guide.archetype}
              onChange={(event) =>
                apply(withGuide(values, {}, { ...guide, archetype: event.target.checked }))
              }
            />
            Regra de arquétipo livre
          </label>
        )}
        <button type="button" className="lnk" onClick={() => onEditFeat(null, level)}>
          Talento a mais
        </button>
      </div>
      {Array.from({ length: last }, (_, index) => renderLevel(index + 1))}
      <div className="linha">
        {level < 20 && (
          <button type="button" className="btn" onClick={() => onLevel(level + 1)}>
            Subir para o nível {level + 1}
          </button>
        )}
        {level > 1 && (
          <button type="button" className="lnk" onClick={() => onLevel(level - 1)}>
            Voltar para o nível {level - 1}
          </button>
        )}
      </div>
    </div>
  );
}

/** Uma ficha preenchida à mão guarda os números dela até a pessoa pedir para distribuir. */
export const ByHand = ({
  values,
  apply,
}: {
  values: SheetValues;
  apply: (changes: Changes) => void;
}) => (
  <p className="mut">
    Os atributos e as perícias até o nível {guideOf(values).from} foram postos à mão.{' '}
    <button type="button" className="lnk" onClick={() => apply(restartBoosts(values))}>
      Distribuir de novo por aqui
    </button>
  </p>
);
