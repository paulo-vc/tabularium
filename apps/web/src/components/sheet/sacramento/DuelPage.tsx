import { drawCard, type DuelView } from '@tabula/domain';
import { useState } from 'react';
import { cardName, SUITS, VALUES } from './book';
import { useSac, type LiveDuelPlace } from './context';
import {
  bestHand,
  compare,
  HANDS,
  presenceOf,
  PRESENCES,
  type DuelState,
  type Hand,
  type Place,
} from './duel';
import { DuelBoard } from './DuelBoard';
import { art } from './look';
import { Paper, Pick, PlayingCard, Segments, Stepper } from './parts';

const handName = ({ score: [hand = 0] }: Hand) => HANDS[hand];

export function DuelPage() {
  const { duel, live } = useSac();
  return (
    <div className="tela">
      <Paper label="Duelo">
        {live?.view ? (
          <LiveTable live={live} view={live.view} />
        ) : duel ? (
          <Table duel={duel} />
        ) : (
          <Start />
        )}
      </Paper>
    </div>
  );
}

/** O duelo da mesa: o que cada um faz passa pelo Mestre, e a Vida se risca aqui. */
function LiveTable({ live, view }: { live: LiveDuelPlace; view: DuelView }) {
  const { character, sheet, update } = useSac();
  return (
    <DuelBoard
      key={view.id}
      view={view}
      mine={live.mine}
      act={live.act}
      sina={character.sina}
      onSwap={() =>
        update('Sina', (now) => {
          now.sina = Math.max(0, now.sina - 1);
        })
      }
      outcome={({ won, hurt, folded, shot }) => {
        if (live.mine === null || won) return null;
        if (live.settled) return <p className="mu">Já está na ficha.</p>;
        return (
          <button
            type="button"
            className="bt cmp justify-self-start"
            onClick={() => {
              update('Tiro do duelo', (now) => {
                if (folded) {
                  now.stained = true;
                  if (shot) now.lost = Math.max(now.lost, sheet.lifeMax - 1);
                } else now.lost = Math.min(sheet.lifeMax, now.lost + hurt);
              });
              live.settle();
            }}
          >
            {!folded
              ? `Riscar ${hurt} de Vida`
              : shot
                ? 'Ficar com 1 de Vida e a honra manchada'
                : 'Manchar a honra'}
          </button>
        );
      }}
    />
  );
}

function Start() {
  const { sheet, setDuel, live, say } = useSac();
  const [against, setAgainst] = useState<'juiz' | 'jogador'>('juiz');
  return (
    <div className="dini">
      <img src={art('aco')} alt="" />
      <h2>Duelo</h2>
      <p>
        Cada um recebe duas cartas e cinco vão para a mesa. Quem fizer a melhor mão é o mais rápido
        no gatilho.
      </p>
      <Segments
        label="Contra"
        value={against}
        options={[
          ['juiz', 'Um personagem do Juiz'],
          ['jogador', 'Outro jogador'],
        ]}
        onChange={setAgainst}
      />
      <button
        type="button"
        className="bt cmp"
        disabled={sheet.life === 0}
        onClick={() => {
          const cards: string[] = [];
          while (cards.length < 9) cards.push(drawCard(cards));
          setDuel({
            mine: cards.slice(0, 2),
            rival: cards.slice(2, 4),
            table: cards.slice(4),
            player: against === 'jogador',
            bet: 1,
            phase: 'aposta',
            end: '',
          });
        }}
      >
        {sheet.life ? 'Dar as cartas' : 'Sem Vida para apostar'}
      </button>
      {live && (
        <>
          <button
            type="button"
            className="bt"
            disabled={sheet.life === 0}
            onClick={() => {
              live.act({ kind: 'chamar' });
              say('O Juiz recebeu o seu desafio.');
            }}
          >
            Desafiar na mesa ao vivo
          </button>
          <p className="mu">
            O Juiz escolhe o adversário e dá as cartas. As de cima são só para treinar ou jogar com
            baralho de verdade.
          </p>
        </>
      )}
    </div>
  );
}

function Table({ duel }: { duel: DuelState }) {
  const { character, sheet, update, say, setDuel } = useSac();
  const [picked, setPicked] = useState<{ place: Place; index: number } | null>(null);
  const [value, setValue] = useState<string>('A');
  const [suit, setSuit] = useState<string>('♠');
  const mine = bestHand([...duel.mine, ...duel.table]);
  const rival = bestHand([...duel.rival, ...duel.table]);
  const open = duel.phase === 'revelado' || duel.phase === 'fim';
  const result = open ? compare(mine, rival) : 0;
  const bet = Math.min(Math.max(1, duel.bet), Math.max(1, sheet.life));
  const change = (edit: Partial<DuelState>) => setDuel({ ...duel, ...edit });
  const all = [...duel.mine, ...duel.rival, ...duel.table];
  const swap = (card: string) => {
    if (!picked) return;
    const cards = [...duel[picked.place]];
    cards[picked.index] = card;
    change({ [picked.place]: cards });
    setPicked(null);
  };
  const finish = (end: string) => change({ phase: 'fim', end });

  const ours = duel.player && result !== 0 ? presenceOf(mine) : undefined;
  const theirs = duel.player && result !== 0 ? presenceOf(rival) : undefined;
  const cancelled = ours !== undefined && ours === theirs;
  // A Enfermeira de quem perde impede a morte.
  const nursed = result < 0 && ours === '♥' && !cancelled;
  const hurt = nursed ? Math.max(0, Math.min(bet, sheet.life - 1)) : bet;

  const row = (place: Place, title: string, hand?: Hand, hidden = false) => (
    <div className={`dl ${place === 'table' ? 'preto' : ''}`}>
      <h3>
        {title}
        {hand && <small>{handName(hand)}</small>}
      </h3>
      <div className="crts">
        {duel[place].map((card, index) => {
          if (hidden)
            return <div key={index} className="crt vrs" role="img" aria-label="Carta virada" />;
          const chosen = picked?.place === place && picked.index === index;
          const wins =
            place === 'mine'
              ? result >= 0 && mine
              : place === 'rival'
                ? result <= 0 && rival
                : result < 0
                  ? rival
                  : mine;
          const mark = open && wins ? (wins.cards.includes(card) ? 'boa' : 'fora') : '';
          return (
            <PlayingCard
              key={index}
              card={card}
              className={`${chosen ? 'esq' : ''} ${mark}`}
              pressed={chosen}
              onClick={
                duel.phase === 'fim' ? undefined : () => setPicked(chosen ? null : { place, index })
              }
            />
          );
        })}
      </div>
    </div>
  );
  const pickedCard = picked && duel[picked.place][picked.index];
  return (
    <div className="dgr">
      <div className="mesa2">
        {row('rival', 'Rival', open ? rival : undefined, !open)}
        {row('table', 'Mesa')}
        {row('mine', 'Você', mine)}
      </div>
      <div className="dac" aria-live="polite">
        {duel.phase === 'fim' ? (
          <>
            <h2>{duel.end}</h2>
            <button type="button" className="bt" onClick={() => setDuel(null)}>
              Fechar o duelo
            </button>
          </>
        ) : duel.phase === 'revelado' ? (
          <>
            <h2>
              {result > 0
                ? 'Você foi mais rápido'
                : result < 0
                  ? 'O rival foi mais rápido'
                  : 'Empate'}
            </h2>
            <p>
              {result > 0
                ? `Você sai ileso. O rival risca ${bet} de Vida.`
                : result < 0
                  ? `Você leva o tiro e risca ${hurt} de Vida${nursed ? ', porque a Enfermeira impede a morte' : ''}.`
                  : 'As mãos se igualam. O livro não resolve esse caso: decidam com o Juiz.'}
            </p>
            {cancelled ? (
              <p className="mu">As duas mãos chamaram a mesma Presença. Elas se anulam.</p>
            ) : (
              (
                [
                  [ours, result > 0, 'Você'],
                  [theirs, result < 0, 'Rival'],
                ] as const
              ).map(([presence, won, who]) => {
                const one = presence && PRESENCES[presence];
                return (
                  one && (
                    <div className="prs" key={who}>
                      <b>
                        {presence}
                        {'\uFE0E'} {one.name}
                      </b>
                      <small>
                        {who}, {won ? 'vencendo' : 'perdendo'}. Representa {one.stands}.
                      </small>
                      <p>{won ? one.won : one.lost}</p>
                    </div>
                  )
                );
              })
            )}
            <div className="acs">
              {result < 0 && (
                <button
                  type="button"
                  className="bt cmp"
                  onClick={() => {
                    const left = Math.max(0, sheet.life - hurt);
                    update('Tiro do duelo', (now) => {
                      now.lost += hurt;
                    });
                    finish(
                      left
                        ? `Restam ${left} de Vida`
                        : 'Sem Vida: faça o Teste de Morte ou gaste uma Sina',
                    );
                  }}
                >
                  Riscar {hurt} de Vida
                </button>
              )}
              <button type="button" className="bt" onClick={() => setDuel(null)}>
                Fechar o duelo
              </button>
            </div>
          </>
        ) : duel.phase === 'desistiu' ? (
          <>
            <h2>Você desistiu</h2>
            <p>O que o rival fez?</p>
            <div className="acs">
              <button
                type="button"
                className="bt cmp"
                onClick={() => {
                  update('Desistir do duelo', (now) => {
                    now.lost = Math.max(now.lost, sheet.lifeMax - 1);
                    now.stained = true;
                  });
                  finish('Caído, com 1 de Vida e a honra manchada');
                }}
              >
                Atirou mesmo assim
              </button>
              <button
                type="button"
                className="bt"
                onClick={() => {
                  update('Desistir do duelo', (now) => {
                    now.stained = true;
                  });
                  finish('Vivo, mas com a honra manchada');
                }}
              >
                Me poupou
              </button>
              <button type="button" className="bt" onClick={() => change({ phase: 'aposta' })}>
                Voltar
              </button>
            </div>
            <p className="mu">
              Se atirar, você fica com 1 de Vida e desmaia. Nos dois casos, −1 em Violência até
              recuperar a honra.
            </p>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3>Aposta em Vida</h3>
              <Stepper
                className="w-[140px]"
                label="aposta"
                value={bet}
                min={1}
                max={Math.max(1, sheet.life)}
                onChange={(next) => change({ bet: next })}
              />
              <button type="button" className="bt" onClick={() => change({ bet: sheet.life })}>
                Tudo
              </button>
            </div>
            <p className="mu">
              Quem não cobre a aposta está desistindo.
              {duel.player &&
                ' Entre jogadores, Atributo também vale: 1 ponto por 1. Esse ajuste é feito na ficha.'}
            </p>
            <div className="acs">
              <button
                type="button"
                className="bt cmp"
                onClick={() => {
                  setPicked(null);
                  change({ bet, phase: 'revelado' });
                }}
              >
                Revelar
              </button>
              <button
                type="button"
                className="bt"
                onClick={() => {
                  setPicked(null);
                  change({ phase: 'desistiu' });
                }}
              >
                Desistir
              </button>
            </div>
          </>
        )}
        {duel.phase !== 'fim' &&
          (picked && pickedCard ? (
            <div className="tcr">
              <b>{cardName(pickedCard)}</b>
              {picked.place === 'mine' && duel.phase === 'aposta' && (
                <button
                  type="button"
                  className="bt"
                  disabled={character.sina === 0}
                  onClick={() => {
                    update('Sina', (now) => {
                      now.sina = Math.max(0, now.sina - 1);
                    });
                    swap(drawCard(all));
                    say('Sina gasta: carta trocada. O Juiz também ganha uma.');
                  }}
                >
                  {character.sina ? 'Gastar Sina e puxar outra' : 'Sem Sina para trocar'}
                </button>
              )}
              <div className="acs">
                <Pick
                  label="Valor da carta"
                  value={value}
                  options={VALUES.map((one) => [one, one] as const)}
                  onChange={setValue}
                />
                <Pick label="Naipe da carta" value={suit} options={SUITS} onChange={setSuit} />
                <button
                  type="button"
                  className="bt"
                  onClick={() => {
                    if (all.includes(value + suit)) say('Essa carta já está no duelo.');
                    else swap(value + suit);
                  }}
                >
                  Marcar carta real
                </button>
              </div>
            </div>
          ) : (
            <p className="mu">
              Toque numa carta para trocar com Sina ou marcar a que saiu no baralho de verdade.
            </p>
          ))}
      </div>
    </div>
  );
}
