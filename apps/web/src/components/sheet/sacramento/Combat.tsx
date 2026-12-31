import { drawCard } from '@tabula/domain';
import { useState } from 'react';
import { BACKGROUNDS, cardName, DISCARDS, PAINS, SUITS, VALUES, valueOf, VIOLENCE } from './book';
import { useRolls, useSac } from './context';
import { art } from './look';
import { Block, Circles, Dots, Fold, Pick, PlayingCard, Segments, Stepper } from './parts';
import { cardOf, checkOf, diceText, endCombat, knows, PAIN_MAX } from './rules';
import { ACTION_SLOTS, MOVE_SLOTS } from './template-id';
import { PointsLeft } from './Who';

export function CombatPage() {
  return (
    <>
      <Numbers />
      <TurnBar />
      <Situation />
      <div className="duo">
        <Life />
        <Pain />
      </div>
      <div className="duo mt-2.5">
        <Initiative />
        <Fate />
      </div>
      <Backgrounds />
    </>
  );
}

function Numbers() {
  const { character, sheet } = useSac();
  const card = cardOf(character);
  return (
    <div className="num4">
      {(
        [
          ['mov', 'Movimentos', sheet.moves],
          ['aco', 'Ações', sheet.actions],
          ['def', 'Defesa', sheet.defense],
        ] as const
      ).map(([drawing, name, value]) => (
        <div key={name}>
          <img className="sm" src={art(drawing)} alt="" />
          <span>{name}</span>
          <b aria-label={name}>{value}</b>
        </div>
      ))}
      <div>
        <span>Iniciativa</span>
        {card ? (
          <PlayingCard card={card} />
        ) : character.discard ? (
          <b className="ult">Último</b>
        ) : (
          <b style={{ opacity: 0.5 }}>?</b>
        )}
      </div>
    </div>
  );
}

/** As Ações e os Movimentos deste turno; na mesa, também de quem é a vez. */
function TurnBar() {
  const { sheet, turn } = useSac();
  const { spent, toggle, says, next } = turn;
  return (
    <section className="turno preto" aria-label="Turno">
      {(
        [
          ['Ação', 'Ações', 'aco', ACTION_SLOTS, sheet.actions],
          ['Movimento', 'Movimentos', 'mov', MOVE_SLOTS, sheet.moves],
        ] as const
      ).map(([one, many, drawing, slots, count]) => (
        <span key={one} className="gasto">
          {many}
          {slots.slice(0, count).map((slot, index) => {
            const used = spent.includes(slot);
            return (
              <button
                key={slot}
                type="button"
                aria-pressed={used}
                aria-label={`${one} ${index + 1}: ${used ? 'gasta' : 'livre'}`}
                onClick={() => toggle(slot)}
              >
                <img src={art(drawing)} alt="" />
              </button>
            );
          })}
        </span>
      ))}
      <p role="status">{says || 'Atirar e recarregar gastam sozinhos.'}</p>
      {next && (
        <button type="button" className="bt" onClick={next.go}>
          {next.label}
        </button>
      )}
    </section>
  );
}

function Situation() {
  const { character, sheet, update } = useSac();
  const { cover, surprised, stained, penalty } = character;
  const notes = [
    cover && 'Entrar e sair da cobertura gasta 1 Movimento.',
    cover === 'completa' && 'Atirar da cobertura completa: −1 em Violência.',
    surprised &&
      (knows(sheet.abilities, 'botija')
        ? 'Boca na Botija: a surpresa não muda sua Defesa.'
        : 'Surpresa: a Defesa cai para 3.'),
    penalty === 6 && 'Desorientação: −1 em Violência.',
    stained && 'Honra manchada: −1 em Violência.',
  ].filter(Boolean);
  return (
    <>
      <div className="sit2">
        <Segments
          label="Cobertura"
          value={cover}
          options={[
            ['', 'Sem'],
            ['parcial', 'Parcial +1'],
            ['completa', 'Completa +2'],
          ]}
          onChange={(next) =>
            update('Cobertura', (now) => {
              now.cover = next;
            })
          }
        />
        <button
          type="button"
          className={`sur ${surprised ? 'on' : ''}`}
          aria-pressed={surprised}
          onClick={() =>
            update('Surpresa', (now) => {
              now.surprised = !now.surprised;
            })
          }
        >
          Pego de surpresa
        </button>
      </div>
      {notes.length > 0 && (
        <p className="mu mb-2">
          {notes.join(' ')}{' '}
          {stained && (
            <button
              type="button"
              className="lk"
              onClick={() =>
                update('Honra', (now) => {
                  now.stained = false;
                })
              }
            >
              Recuperei a honra
            </button>
          )}
        </p>
      )}
    </>
  );
}

function Life() {
  const { character, sheet, update } = useSac();
  return (
    <Block
      title="Círculos de Vida"
      end={<span>{sheet.life ? `${sheet.life} de ${sheet.lifeMax}` : 'Sem Vida'}</span>}
    >
      <Circles
        kind="Vida"
        filled={sheet.life}
        total={sheet.lifeMax}
        onChange={(life) =>
          update('Vida', (now) => {
            now.lost = sheet.lifeMax - life;
          })
        }
      />
      <p className="sit">{sheet.lifeFrom}</p>
      <div className="lvr">
        <span>Círculos a mais</span>
        <Stepper
          className="mini"
          label="círculos de Vida a mais"
          value={character.extraLife}
          min={-20}
          max={40}
          onChange={(value) =>
            update('Vida a mais', (now) => {
              now.extraLife = value;
            })
          }
        />
      </div>
    </Block>
  );
}

function Pain() {
  const { character, update } = useSac();
  const rolls = useRolls();
  const { pain, penalty } = character;
  const full = pain === PAIN_MAX;
  const suffer = (value: number) =>
    update('Penalidade', (now) => {
      now.penalty = value;
    });
  const table = (
    <ol className="dor">
      {PAINS.map(([name, text], index) => (
        <li key={name}>
          <button
            type="button"
            className={penalty === index + 1 ? 'agora' : ''}
            aria-pressed={penalty === index + 1}
            onClick={() => suffer(penalty === index + 1 ? 0 : index + 1)}
          >
            <b>{index + 1}</b>
            <b>{name}</b>
            <span>{text}</span>
          </button>
        </li>
      ))}
    </ol>
  );
  return (
    <Block
      title="Círculos de Dor"
      end={
        full && (
          <button
            type="button"
            className="bt !min-h-[34px] !text-[19px]"
            onClick={() => {
              if (rolls.on)
                rolls.roll('Dor cheia', '1d6', (total) => {
                  suffer(total);
                  const [name = '', text = ''] = PAINS[total - 1] ?? [];
                  return `${name}: ${text}`;
                });
              else suffer(1 + Math.floor(Math.random() * 6));
            }}
          >
            Rolar 1d6
          </button>
        )
      }
    >
      <Circles
        kind="Dor"
        filled={pain}
        total={PAIN_MAX}
        onChange={(value) =>
          update('Dor', (now) => {
            now.pain = value;
            if (value < PAIN_MAX) now.penalty = 0;
          })
        }
      />
      <p className="sit">
        {!full
          ? 'Ao riscar o sexto círculo, role 1d6 na tabela.'
          : penalty
            ? 'Penalidade em vigor:'
            : 'Dor cheia. Role 1d6 ou toque no resultado.'}
      </p>
      {full ? table : <Fold title="Ver penalidades">{table}</Fold>}
    </Block>
  );
}

function Initiative() {
  const { character, sheet, turn, update, sendCard, taken, canSend } = useSac();
  const [asked, setAsked] = useState<string | null>(null);
  const [value, setValue] = useState<string>('A');
  const [suit, setSuit] = useState<string>('♠');
  const { hand, chosen, discard } = character;
  const card = cardOf(character);
  const reward = card && DISCARDS[valueOf(card)];
  const count = asked ?? String(Math.min(3, sheet.cards));
  const take = (cards: string[]) => {
    update('Iniciativa', (now) => {
      now.hand = cards;
      now.chosen = -1;
      now.discard = '';
    });
    if (cards.length === 1 && cards[0]) sendCard(cards[0]);
  };
  return (
    <Block
      title="Iniciativa"
      end={
        <span>
          {discard
            ? `Age por último. ${DISCARDS[discard] ?? ''}`
            : hand.length === 0
              ? 'Sem carta'
              : card
                ? cardName(card)
                : 'Toque na que vai usar'}
        </span>
      }
    >
      <div className="crts">
        {hand.length === 0 && <div className="crt nada" />}
        {hand.map((one, index) => (
          <PlayingCard
            key={one}
            card={one}
            className={
              hand.length > 1 && chosen >= 0 ? (index === chosen ? 'esq' : 'fora') : undefined
            }
            pressed={index === chosen}
            onClick={
              hand.length > 1
                ? () => {
                    update('Iniciativa', (now) => {
                      now.chosen = index === now.chosen ? -1 : index;
                    });
                    if (index !== chosen) sendCard(one);
                  }
                : undefined
            }
          />
        ))}
      </div>
      <div className="acs">
        <button
          type="button"
          className={`bt ${turn.waiting && hand.length === 0 && !discard ? 'cmp' : ''}`}
          onClick={() => {
            const cards: string[] = [];
            while (cards.length < Number(count)) cards.push(drawCard([...taken, ...cards]));
            take(cards);
          }}
        >
          Puxar
        </button>
        <Pick
          label="Quantas cartas puxar"
          value={count}
          options={[
            ['1', '1 carta'],
            ['2', '2 cartas'],
            ['3', '3 cartas'],
          ]}
          onChange={setAsked}
        />
        {card && canSend && (
          <button type="button" className="bt cmp" onClick={() => sendCard(card)}>
            Usar na mesa
          </button>
        )}
        <button type="button" className="bt" onClick={() => update('Fim do combate', endCombat)}>
          Fim do combate
        </button>
        {card && reward && (
          <button
            type="button"
            className="bt cmp"
            onClick={() => {
              update('Descartar', (now) => {
                now.discard = valueOf(card);
                now.hand = [];
                now.chosen = -1;
              });
              sendCard(card, true);
            }}
          >
            Descartar: {reward}, e agir por último
          </button>
        )}
      </div>
      <Fold title="Usando baralho de verdade? Marque a carta que saiu">
        <div className="acs">
          <Pick
            label="Valor da carta"
            value={value}
            options={VALUES.map((one) => [one, one] as const)}
            onChange={setValue}
          />
          <Pick label="Naipe da carta" value={suit} options={SUITS} onChange={setSuit} />
          <button type="button" className="bt" onClick={() => take([value + suit])}>
            É esta
          </button>
        </div>
      </Fold>
    </Block>
  );
}

function Fate() {
  const { character, update, say, go } = useSac();
  const { sina } = character;
  const use = (what: string) => {
    update('Sina', (now) => {
      now.sina = Math.max(0, now.sina - 1);
    });
    say(`Sina gasta: ${what} O Juiz também ganha uma.`);
  };
  return (
    <Block
      title="Sina"
      end={<span>{sina ? `${sina} de 2 guardadas` : 'Toque quando ganhar uma'}</span>}
    >
      <div className="sns">
        {[0, 1].map((index) => (
          <button
            key={index}
            type="button"
            className={index < sina ? '' : 'no'}
            aria-pressed={index < sina}
            aria-label={`Sina ${index + 1}: ${index < sina ? 'guardada' : 'vazia'}`}
            onClick={() =>
              update('Sina', (now) => {
                now.sina = index < now.sina ? index : index + 1;
              })
            }
          >
            <img src={art('sina')} alt="" />
          </button>
        ))}
      </div>
      {sina > 0 && (
        <div className="usa">
          <button
            type="button"
            className="bt"
            onClick={() => use('refaça o teste, seu ou de um aliado.')}
          >
            Refazer um teste que falhou
          </button>
          <button
            type="button"
            className="bt"
            onClick={() => use('o morto volta. Só vale até 1 rodada depois da morte.')}
          >
            Trazer um morto de volta
          </button>
          <button type="button" className="bt" onClick={() => go('duelo')}>
            Usar no duelo
          </button>
        </div>
      )}
      <Fold title="Como se ganha Sina">
        <ul>
          <li>Fazer uma façanha arriscada, digna de cinema</li>
          <li>Seguir a sua Redenção de um jeito que mexa na história</li>
          <li>Abrir mão de uma vantagem egoísta</li>
          <li>Resolver o conflito com uma boa ideia</li>
          <li>Se arriscar por um inocente</li>
        </ul>
        <p className="mu">Quem decide é o Juiz. No máximo duas por sessão.</p>
      </Fold>
    </Block>
  );
}

/** Os pontos dos antecedentes, na ordem das duas colunas. Tocar no nome rola o teste. */
export function BackgroundList() {
  const { character, sheet, library, update } = useSac();
  const rolls = useRolls();
  const [open, setOpen] = useState(-1);
  return (
    <div className="antl">
      {[0, 4, 1, 5, 2, 6, 3, VIOLENCE].map((at) => {
        const [name = '', text = ''] = BACKGROUNDS[at] ?? [];
        const check = checkOf(character, sheet, library, at);
        const face = (
          <>
            <img src={art(`a${at}`)} alt="" />
            <span>
              <h3>{name}</h3>
              <em>{diceText(check)}</em>
            </span>
          </>
        );
        return (
          <div className="al" key={name}>
            {rolls.on ? (
              <button
                type="button"
                className="rola"
                aria-label={`Testar ${name}, ${diceText(check)}`}
                onClick={() => rolls.check(check)}
              >
                {face}
              </button>
            ) : (
              <div className="rola">{face}</div>
            )}
            <button
              type="button"
              className="inf"
              aria-expanded={open === at}
              aria-label={`O que é ${name}`}
              onClick={() => setOpen(open === at ? -1 : at)}
            >
              <i>i</i>
            </button>
            <Dots
              className="ds"
              label={name}
              value={character.backgrounds[at] ?? 0}
              onChange={(value) =>
                update(name, (now) => {
                  now.backgrounds[at] = value;
                })
              }
            />
            {open === at && <p>{text}</p>}
          </div>
        );
      })}
    </div>
  );
}
export function BackgroundPoints() {
  const { character, sheet } = useSac();
  return sheet.level < 2 && character.backgrounds.some((value) => value > 2) ? (
    <span className="warn">No nível 1, o máximo é 2 por antecedente</span>
  ) : (
    <PointsLeft points={sheet.points.backgrounds} />
  );
}
const Backgrounds = () => (
  <Block title="Antecedentes" end={<BackgroundPoints />} className="mt-2.5">
    <BackgroundList />
  </Block>
);
