import { ATTRIBUTES, LEVELS } from './book';
import { useSac } from './context';
import { art } from './look';
import { LifeIcon, Paper, Stepper, TextInput } from './parts';
import { levelOfXp, pointsText, type Points } from './rules';

const GIVES = [
  <>
    +1 <LifeIcon /> por ponto
  </>,
  '+1 Movimento por ponto',
  '+1 Antecedente por ponto',
  '+1 Ação de Combate por ponto',
];
const DRAWINGS = ['fisico', 'velocidade', 'intelecto', 'coragem'];

export const PointsLeft = ({ points }: { points: Points }) => (
  <span className={points.spent > points.total ? 'warn' : ''}>{pointsText(points)}</span>
);

/** O nível, que segue o XP até alguém mudar à mão. */
export function LevelStepper() {
  const { character, sheet, update } = useSac();
  return (
    <>
      {character.ownLevel > 0 && (
        <button
          type="button"
          className="lk"
          onClick={() =>
            update('Nível', (now) => {
              now.ownLevel = 0;
            })
          }
        >
          Seguir o XP
        </button>
      )}
      <Stepper
        className="mini"
        label="nível"
        value={sheet.level}
        min={1}
        max={30}
        onChange={(level) =>
          update('Nível', (now) => {
            now.ownLevel = level === levelOfXp(now.xp) ? 0 : level;
          })
        }
      />
    </>
  );
}
export function xpText(xp: number, level: number, byHand: boolean) {
  if (byHand) return `${xp} XP. Nível definido à mão`;
  const next = LEVELS[level];
  return next
    ? `${xp} XP. Faltam ${next[0] - xp} para o nível ${level + 1}`
    : `${xp} XP. Nível máximo`;
}

export function Attributes() {
  const { character, update } = useSac();
  return ATTRIBUTES.map((name, at) => (
    <div className="at" key={name}>
      <img src={art(DRAWINGS[at] ?? '')} alt="" />
      <div>
        <h3>{name}</h3>
        <Stepper
          label={name}
          value={character.attributes[at] ?? 0}
          max={9}
          onChange={(value) =>
            update(name, (now) => {
              now.attributes[at] = value;
            })
          }
        />
      </div>
      <p>{GIVES[at]}</p>
    </div>
  ));
}

/** Quem é: o retrato, o nome, o nível e os atributos. */
export function WhoColumn() {
  const { character, sheet, name, rename, portraitPicker, update } = useSac();
  const { xp, ownLevel } = character;
  const [from] = LEVELS[Math.min(sheet.level, LEVELS.length) - 1] ?? [0];
  const next = LEVELS[sheet.level]?.[0];
  const progress = next === undefined ? 1 : Math.max(0, Math.min(1, (xp - from) / (next - from)));
  return (
    <div className="col">
      <Paper label="Quem é">
        <div className="quem">
          <div className="foto">
            {portraitPicker}
            {sheet.life === 0 && <div className="morto">Caído</div>}
          </div>
          <div>
            <TextInput
              area
              rows={1}
              className="nome"
              aria-label="Nome"
              placeholder="Sem nome"
              maxLength={80}
              readOnly={!rename}
              value={name}
              onChange={(value) => rename?.(value.replace(/\n/g, ' '))}
            />
            <TextInput
              className="papo"
              aria-label="Conceito"
              placeholder="Quem é, numa frase"
              value={character.concept}
              onChange={(value) =>
                update('campo conceito', (now) => {
                  now.concept = value;
                })
              }
            />
          </div>
        </div>
        <div className="niv">
          <b>Nv {sheet.level}</b>
          <p>{xpText(xp, sheet.level, ownLevel > 0)}</p>
          <div className="bar">
            <i style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="lvr">
            <span>Mudar nível</span>
            <LevelStepper />
          </div>
        </div>
      </Paper>
      <Paper dark label="Atributos">
        <h2>Atributos</h2>
        <Attributes />
        <div className="lvr">
          <PointsLeft points={sheet.points.attributes} />
          <span className="flex items-center gap-[7px]">
            Extras
            <Stepper
              className="mini"
              label="pontos extras de Atributo"
              value={character.extraAttributes}
              max={20}
              onChange={(value) =>
                update('Atributos extras', (now) => {
                  now.extraAttributes = value;
                })
              }
            />
          </span>
        </div>
      </Paper>
    </div>
  );
}
