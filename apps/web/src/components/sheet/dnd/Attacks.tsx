import { signed } from './book';
import { useDnd, useRolls } from './context';
import { Icon } from './icons';
import { IconButton, Section } from './parts';
import type { Attack } from './rules';

/** Os espaços que dá para gastar: os da classe e os do pacto. */
export function useSlots() {
  const { character, sheet } = useDnd();
  return [
    ...sheet.slots.map((max, index) => ({
      circle: index + 1,
      pact: false,
      max,
      left: Math.max(0, max - (character.slots[index] ?? 0)),
    })),
    {
      circle: sheet.pact.circle,
      pact: true,
      max: sheet.pact.count,
      left: Math.max(0, sheet.pact.count - character.pact),
    },
  ].filter(({ max }) => max > 0);
}

export function Attacks() {
  const { character, sheet, update, go, spend } = useDnd();
  const { check, roll, on } = useRolls();
  const slots = useSlots();
  const paladin = sheet.classes.paladino ?? 0;
  const sneak = character.active.includes('furtivo');
  const fiend = character.active.includes('profano');
  const toggle = (label: string, id: string) =>
    update(label, (now) => {
      now.active = now.active.includes(id)
        ? now.active.filter((one) => one !== id)
        : [...now.active, id];
    });
  const changeAmmo = (attack: Attack, by: number) =>
    update('Munição', (now) => {
      const ammo = now.items.find(({ id }) => id === attack.ammo?.id);
      if (ammo) ammo.count = Math.max(0, ammo.count + by);
    });
  const strike = (attack: Attack) => {
    if (attack.ammo) changeAmmo(attack, -1);
    spend('acao');
    const { damage: expression, damageType: type, extraDice } = attack;
    check(attack.name, attack.bonus, {
      disadvantage: sheet.disadvantage.attacks || sheet.clumsy,
      crit: attack.crit,
      damages: expression
        ? [
            { expression, type, extraDice },
            ...(sheet.sneakDice > 0 && sneak
              ? [{ name: 'Furtivo', expression: `${sheet.sneakDice}d6`, type: 'furtivo' }]
              : []),
            ...(paladin >= 11 && attack.melee
              ? [{ name: 'Radiante', expression: '1d8', type: 'radiante' }]
              : []),
          ]
        : [],
    });
  };
  return (
    <Section
      title="Ataques"
      end={<IconButton icon="mais" label="Equipar outra arma" onClick={() => go('itens')} />}
    >
      {sheet.attacksPerAction > 1 && (
        <p className="dim mb-1">{sheet.attacksPerAction} ataques na ação de Atacar.</p>
      )}
      {sheet.attacks.map((attack) => (
        <div key={attack.id} className="row flex items-center gap-3 py-2">
          <div className="min-w-0 flex-1">
            <b>{attack.name}</b>
            {!attack.proficient && <span className="ac text-[.9rem]"> sem proficiência</span>}
            <div className="dim text-[.92rem] leading-tight">
              {[
                attack.damageType,
                ...attack.tags,
                attack.crit < 20 && `crítico ${attack.crit} a 20`,
              ]
                .filter(Boolean)
                .join(', ')}
            </div>
            {attack.ammo && (
              <div className="mt-1 flex items-center gap-1 text-[.95rem]">
                <Icon name="flecha" size={16} />
                <span>
                  {attack.ammo.name}: <b>{attack.ammo.count}</b>
                </span>
                <IconButton
                  icon="menos"
                  label={`Gastar 1 ${attack.ammo.name}`}
                  disabled={attack.ammo.count < 1}
                  onClick={() => changeAmmo(attack, -1)}
                />
                <IconButton
                  icon="mais"
                  label={`Recuperar 1 ${attack.ammo.name}`}
                  onClick={() => changeAmmo(attack, 1)}
                />
              </div>
            )}
          </div>
          <button
            type="button"
            className="b"
            disabled={(!on && !attack.ammo) || (attack.ammo?.count ?? 1) < 1}
            aria-label={`Atacar com ${attack.name}, ${signed(attack.bonus)}`}
            title={attack.ammo ? 'Atacar e gastar 1 munição' : 'Atacar'}
            onClick={() => strike(attack)}
          >
            <span className="fc">{signed(attack.bonus)}</span>
          </button>
          <button
            type="button"
            className="b"
            style={{ minWidth: 88 }}
            disabled={!on || !attack.damage}
            aria-label={`Dano de ${attack.name}, ${attack.damage || 'especial'}`}
            title="Rolar só o dano"
            onClick={() => roll(`Dano: ${attack.name}`, attack.damage, { type: attack.damageType })}
          >
            {attack.damage || 'especial'}
          </button>
        </div>
      ))}
      {paladin >= 2 && (
        <div className="row mt-1 pt-2">
          <b>Destruição Divina</b>
          <p className="dim mb-1.5 text-[.93rem]">
            Depois de acertar de perto, escolha o círculo gasto. Contra ínfero ou morto-vivo, marque
            para somar 1d8.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className={`b s ${fiend ? 'sel' : ''}`}
              aria-pressed={fiend}
              onClick={() => toggle('Profano', 'profano')}
            >
              Ínfero ou morto-vivo
            </button>
            {slots.map(({ circle, pact, left }) => (
              <button
                key={`${circle}${pact}`}
                type="button"
                className="b s p"
                disabled={left < 1}
                title={`Restam ${left}`}
                onClick={() => {
                  update('Destruição Divina', (now) => {
                    if (pact) now.pact += 1;
                    else now.slots[circle - 1] = (now.slots[circle - 1] ?? 0) + 1;
                  });
                  if (!on) return;
                  roll(
                    `Destruição Divina, ${circle}º círculo`,
                    `${Math.min(5, circle + 1) + (fiend ? 1 : 0)}d8`,
                    { type: 'radiante' },
                  );
                }}
              >
                {pact && 'Pacto '}
                {circle}º
              </button>
            ))}
          </div>
        </div>
      )}
      {sheet.sneakDice > 0 && (
        <label className="row flex items-center gap-2 pt-2">
          <input
            type="checkbox"
            className="size-5 accent-(--ac)"
            checked={sneak}
            onChange={() => toggle('Furtivo', 'furtivo')}
          />
          <span>Ataque Furtivo no resultado ({sheet.sneakDice}d6)</span>
        </label>
      )}
    </Section>
  );
}
