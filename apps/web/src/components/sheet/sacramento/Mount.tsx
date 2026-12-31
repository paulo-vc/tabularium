import { embedImage, processImage } from '@/lib/image-processing';
import { LOYALTY, RIDING } from './book';
import { TEXT_MAX } from './character';
import { useRolls, useSac } from './context';
import { art } from './look';
import { Circles, LifeIcon, Paper, Stepper, TextInput } from './parts';
import { checkOf, PAIN_MAX, pointsText, type Mount } from './rules';

/** O cavalo: a foto, os pontos, a vida dele e quanto confia em quem monta. */
export function MountPage() {
  const { character, sheet, library, update, say } = useSac();
  const rolls = useRolls();
  const { mount } = character;
  const change = (label: string, edit: Partial<Mount>) =>
    update(label, (now) => {
      Object.assign(now.mount, edit);
    });
  const photo = async (file: File | undefined) => {
    if (!file) return;
    try {
      // A foto mora num campo de texto da ficha: fica pequena para caber.
      const { src } = await embedImage(processImage, file, {
        maxSide: 260,
        maxChars: TEXT_MAX,
      });
      change('Foto da montaria', { photo: src });
    } catch {
      say('Não consegui usar essa imagem. Tente outra.');
    }
  };
  const riding = checkOf(character, sheet, library, RIDING);
  const { spent, total } = sheet.mountPoints;
  return (
    <div className="mont">
      <Paper label="Montaria">
        <h2>Montaria</h2>
        <div className="cav">
          <div className="foto">
            {mount.photo.startsWith('data:image/') ? (
              <img src={mount.photo} alt={`Foto de ${mount.name || 'montaria'}`} />
            ) : (
              <img className="vulto" src={art('montaria')} alt="" />
            )}
            <span>{mount.photo ? 'Trocar foto' : 'Foto da montaria'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Escolher foto da montaria"
              onChange={(event) => {
                void photo(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </div>
          <div>
            <span className="lb">Nome</span>
            <TextInput
              className="letra"
              aria-label="Nome da montaria"
              placeholder="Sem nome"
              maxLength={80}
              value={mount.name}
              onChange={(name) => change('campo montaria', { name })}
            />
            <p className={`mt-3 ${spent > total ? 'warn' : 'mu'}`}>
              {pointsText({ spent, total })} entre Potência e Resistência.
            </p>
            {mount.photo && (
              <button
                type="button"
                className="lk"
                onClick={() => change('Foto da montaria', { photo: '' })}
              >
                Tirar foto
              </button>
            )}
          </div>
        </div>
        <div className="pq">
          <h3>Potência</h3>
          <p>
            1d6 + Potência + Montaria contra NA 6. Montado, 1 Movimento anda 10 m em vez de 3 m.
          </p>
          <Stepper
            label="Potência"
            value={mount.power}
            max={9}
            onChange={(power) => change('Potência', { power })}
          />
        </div>
        {rolls.on && (
          <button
            type="button"
            className="bt mb-3 w-full"
            onClick={() =>
              rolls.check({
                ...riding,
                label: `Galope: ${mount.name || 'montaria'}`,
                bonus: riding.bonus + mount.power,
              })
            }
          >
            Testar Potência
          </button>
        )}
        <div className="pq">
          <h3>Resistência</h3>
          <p>
            +1 <LifeIcon /> por ponto
          </p>
          <Stepper
            label="Resistência"
            value={mount.endurance}
            max={9}
            onChange={(endurance) => change('Resistência', { endurance })}
          />
        </div>
        <h3 className="mt-3 mb-1.5">Círculos de Vida</h3>
        <Circles
          kind="Vida"
          of="da montaria"
          filled={Math.max(0, sheet.mountLife - mount.lost)}
          total={sheet.mountLife}
          onChange={(life) => change('Vida da montaria', { lost: sheet.mountLife - life })}
        />
        <div className="lvr mb-3 !justify-start !gap-3">
          <span>Círculos a mais</span>
          <Stepper
            className="mini"
            label="círculos de Vida a mais da montaria"
            value={mount.extraLife}
            min={-6}
            max={30}
            onChange={(extraLife) => change('Vida da montaria', { extraLife })}
          />
        </div>
        <h3 className="mb-1.5">Círculos de Dor</h3>
        <Circles
          kind="Dor"
          of="da montaria"
          filled={mount.pain}
          total={PAIN_MAX}
          onChange={(pain) => change('Dor da montaria', { pain })}
        />
      </Paper>
      <Paper dark label="Fidelidade">
        <h2>Fidelidade</h2>
        <ol className="fid">
          {LOYALTY.map((text, level) => (
            <li key={level}>
              <button
                type="button"
                className={
                  level === mount.loyalty ? 'c z' : level < mount.loyalty ? 'c' : undefined
                }
                aria-pressed={level === mount.loyalty}
                onClick={() => change('Fidelidade', { loyalty: level })}
              >
                <b>{level}</b>
                <span>{text}</span>
              </button>
            </li>
          ))}
        </ol>
      </Paper>
    </div>
  );
}
