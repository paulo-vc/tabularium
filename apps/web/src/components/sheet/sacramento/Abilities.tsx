import { useState } from 'react';
import { KINDS, matches, repeats, type Ability } from './book';
import { useSac } from './context';
import { AbilityEditor } from './Creations';
import { abilityArt, Levels, Rich, Window } from './parts';

export function AbilityPoints() {
  const { spent, total } = useSac().sheet.points.abilities;
  const { level } = useSac().sheet;
  return (
    <p className={`mu ${spent > total ? 'warn' : ''}`}>
      {spent} de {total} habilidades do nível {level}
    </p>
  );
}

export function AbilitiesPage() {
  const { character, sheet, library, update, open } = useSac();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ owned: string; ability: Ability } | null>(null);
  const owned = character.abilities.flatMap((one) => {
    const ability = library.ability(one.ref);
    return ability && matches(query, ability.name, ability.text) ? [{ id: one.id, ability }] : [];
  });
  return (
    <>
      <div className="bus">
        <input
          type="search"
          aria-label="Buscar habilidade"
          placeholder="Buscar habilidade"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button
          type="button"
          className="bt"
          title="Ordenar de A a Z"
          onClick={() =>
            update('Ordenar', (now, book) => {
              const name = (ref: string) => book.ability(ref)?.name ?? '';
              now.abilities.sort((a, b) => name(a.ref).localeCompare(name(b.ref), 'pt-BR'));
            })
          }
        >
          A–Z
        </button>
        <button
          type="button"
          className="bt mais"
          aria-label="Criar habilidade"
          title="Criar habilidade"
          onClick={() => open(<AbilityEditor take />)}
        >
          +
        </button>
      </div>
      <button type="button" className="bt mb-2 w-full" onClick={() => open(<AbilityCatalog />)}>
        Escolher no catálogo
      </button>
      <AbilityPoints />
      <div className="mt-2">
        {owned.map(({ id, ability }) => (
          <article className="h" key={id} aria-label={ability.name}>
            <header>
              <img className="hi" src={abilityArt(ability)} alt="" />
              <div className="flex-1">
                <h3>{ability.name}</h3>
                <span className="tp">
                  {[ability.kind, ability.mark.toLowerCase()].filter(Boolean).join(', ')}
                </span>
              </div>
              <button
                type="button"
                className="x"
                aria-label={`Remover ${ability.name}`}
                onClick={() =>
                  update(`Remover ${ability.name}`, (now) => {
                    now.abilities = now.abilities.filter((one) => one.id !== id);
                    if (ability.id === 'furia' || ability.base === 'furia') now.fury = false;
                  })
                }
              >
                ×
              </button>
            </header>
            <button
              type="button"
              className="lk float-right ml-2"
              aria-label={`Editar ${ability.name}`}
              onClick={() => setEditing({ owned: id, ability })}
            >
              Editar
            </button>
            <p>
              <Rich>{ability.text}</Rich>
            </p>
            <Levels ability={ability} level={sheet.level} />
            {(ability.id === 'furia' || ability.base === 'furia') && (
              <button
                type="button"
                className={`bt ${character.fury ? 'on' : ''}`}
                aria-pressed={character.fury}
                onClick={() =>
                  update('Fúria', (now) => {
                    now.fury = !now.fury;
                  })
                }
              >
                {character.fury ? 'Em fúria' : 'Entrar em fúria'}
              </button>
            )}
          </article>
        ))}
        {owned.length === 0 && (
          <p className="vaz">{query ? 'Nada encontrado.' : 'Nenhuma habilidade ainda.'}</p>
        )}
      </div>
      {editing && (
        <AbilityEditor
          from={editing.ability}
          replaces={editing.owned}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

/** As habilidades do livro e as criadas, para pegar ou deixar. */
export function AbilityChooser() {
  const { character, sheet, library, update, openOver, newId, say } = useSac();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('Todas');
  const kinds = ['Todas', ...KINDS, 'Criadas'];
  const shown = library.abilities.filter(
    (one) =>
      (kind === 'Todas' || (kind === 'Criadas' ? library.isOwn(one.id) : one.kind === kind)) &&
      matches(query, one.name, one.mark, one.text),
  );
  return (
    <>
      <input
        type="search"
        aria-label="Buscar no catálogo"
        placeholder="Buscar"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="chips">
        {kinds.map((one) => (
          <button
            key={one}
            type="button"
            className={`bt ${one === kind ? 'on' : ''}`}
            aria-pressed={one === kind}
            onClick={() => setKind(one)}
          >
            {one}
          </button>
        ))}
        <button type="button" className="bt cmp" onClick={() => openOver(<AbilityEditor take />)}>
          Criar habilidade
        </button>
      </div>
      <div className="cats">
        {shown.map((ability) => {
          const has = character.abilities.some(({ ref }) => ref === ability.id);
          const again = has && repeats(ability.id);
          return (
            <article className="ci" key={ability.id} aria-label={ability.name}>
              <img className="hi" src={abilityArt(ability)} alt="" loading="lazy" />
              <h3>{ability.name}</h3>
              <button
                type="button"
                className={`bt ${has && !again ? 'on' : ''}`}
                aria-label={`${has && !again ? 'Largar' : 'Pegar'} ${ability.name}`}
                onClick={() => {
                  if (has && !again) {
                    update(`Largar ${ability.name}`, (now) => {
                      now.abilities = now.abilities.filter(({ ref }) => ref !== ability.id);
                    });
                    return;
                  }
                  update(`Pegar ${ability.name}`, (now) => {
                    now.abilities.push({ id: newId(), ref: ability.id });
                  });
                  say(`${ability.name} entrou na ficha.`);
                }}
              >
                {!has ? 'Pegar' : again ? 'Outra vez' : 'Largar'}
              </button>
              <small>{[ability.kind, ability.mark.toLowerCase()].filter(Boolean).join(', ')}</small>
              <p>
                <Rich>{ability.text}</Rich>
              </p>
              <Levels ability={ability} level={sheet.level} />
            </article>
          );
        })}
        {shown.length === 0 && <p className="vaz">Nada encontrado.</p>}
      </div>
    </>
  );
}
const AbilityCatalog = () => (
  <Window title="Habilidades" width={900} footer={<AbilityPoints />}>
    <AbilityChooser />
  </Window>
);
