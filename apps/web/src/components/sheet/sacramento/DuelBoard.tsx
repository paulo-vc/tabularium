import { otherSide, type DuelAction, type DuelSide, type DuelView } from '@tabula/domain';
import { useState, type ReactNode } from 'react';
import { bestHand, compare, HANDS, presenceOf, PRESENCES } from './duel';
import { PlayingCard, Stepper } from './parts';

/**
 * O duelo ao vivo, do lado de quem olha: as próprias cartas viradas para si, as do outro só
 * depois de reveladas. Quem não está nele assiste.
 */
export function DuelBoard({
  view,
  mine,
  act,
  sina,
  onSwap,
  outcome,
}: {
  view: DuelView;
  mine: DuelSide | null;
  act: (action: DuelAction) => void;
  /** Quantas Sinas há para trocar carta; sem ele, a troca é livre. */
  sina?: number;
  onSwap?: () => void;
  /** O que fazer quando acaba: riscar a Vida, fechar. */
  outcome: (end: { won: boolean; hurt: number; folded: boolean; shot: boolean }) => ReactNode;
}) {
  const near = mine ?? 1;
  const far = otherSide(near);
  const { sides, table, bet, phase, folded } = view;
  const [picked, setPicked] = useState<DuelSide | null>(null);
  const life = mine === null ? 0 : (sides[mine].life ?? 0);
  const [asked, setAsked] = useState(0);
  const next = Math.min(Math.max(asked, bet + 1), Math.max(1, life));
  const hands = sides.map(({ cards }) => cards && bestHand([...cards, ...table]));
  const [first, second] = hands;
  const shown = phase === 'revelado' && first && second;
  const result = shown ? compare(first, second) : 0;
  const winner: DuelSide | null = result === 0 ? null : result > 0 ? 0 : 1;
  const name = (side: DuelSide) => (side === mine ? 'Você' : sides[side].name);
  const myTurn = phase === 'aposta' && view.turn === mine;

  // Entre dois jogadores, três naipes iguais na mão chamam uma Presença.
  const called = sides.every(({ sheetId }) => sheetId) && winner !== null && first && second;
  const presences = called ? [presenceOf(first), presenceOf(second)] : [];
  const cancelled = presences[0] !== undefined && presences[0] === presences[1];
  const nursed =
    winner !== null && !cancelled && presences[otherSide(winner)] === '♥' && winner !== mine;
  const hurt = nursed ? Math.max(0, Math.min(bet, life - 1)) : bet;

  const row = (side: DuelSide) => {
    const { cards } = sides[side];
    const hand = hands[side];
    const best = winner === null || winner === side;
    return (
      <div className="dl">
        <h3>
          {name(side)}
          {hand && <small>{HANDS[hand.score[0] ?? 0]}</small>}
        </h3>
        <div className="crts">
          {cards
            ? cards.map((card, index) => (
                <PlayingCard
                  key={index}
                  card={card}
                  className={`${picked === index && side === mine ? 'esq' : ''} ${shown && best && hand ? (hand.cards.includes(card) ? 'boa' : 'fora') : ''}`}
                  pressed={side === mine && picked === index}
                  onClick={
                    side === mine && phase === 'aposta'
                      ? () => setPicked(picked === index ? null : index === 0 ? 0 : 1)
                      : undefined
                  }
                />
              ))
            : [0, 1].map((index) => (
                <div key={index} className="crt vrs" role="img" aria-label="Carta virada" />
              ))}
        </div>
      </div>
    );
  };
  const winning = winner === null ? undefined : hands[winner];
  return (
    <div className="dgr">
      <div className="mesa2">
        {row(far)}
        <div className="dl preto">
          <h3>Mesa</h3>
          <div className="crts">
            {table.map((card) => (
              <PlayingCard
                key={card}
                card={card}
                className={shown && winning ? (winning.cards.includes(card) ? 'boa' : 'fora') : ''}
              />
            ))}
          </div>
        </div>
        {row(near)}
      </div>
      <div className="dac" aria-live="polite">
        {phase === 'aposta' && (
          <>
            <h2>
              {bet === 0
                ? 'As cartas estão na mesa'
                : `${name(otherSide(view.turn))} apostou ${bet} de Vida`}
            </h2>
            {myTurn ? (
              <>
                {life > bet && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3>{bet === 0 ? 'Sua aposta' : 'Aumentar para'}</h3>
                    <Stepper
                      className="w-[140px]"
                      label="aposta"
                      value={next}
                      min={bet + 1}
                      max={life}
                      onChange={setAsked}
                    />
                    <button type="button" className="bt" onClick={() => setAsked(life)}>
                      Tudo
                    </button>
                  </div>
                )}
                <div className="acs">
                  {bet > 0 && (
                    <button
                      type="button"
                      className="bt cmp"
                      onClick={() => act({ kind: 'cobrir' })}
                    >
                      Cobrir e revelar
                    </button>
                  )}
                  {life > bet && (
                    <button
                      type="button"
                      className={`bt ${bet === 0 ? 'cmp' : ''}`}
                      onClick={() => act({ kind: 'apostar', bet: next })}
                    >
                      {bet === 0 ? `Apostar ${next}` : `Aumentar para ${next}`}
                    </button>
                  )}
                  <button type="button" className="bt" onClick={() => act({ kind: 'desistir' })}>
                    Desistir
                  </button>
                </div>
                {bet > life && (
                  <p className="mu">
                    A aposta passa da sua Vida. Dá para cobrir com tudo o que você tem.
                  </p>
                )}
              </>
            ) : (
              <p>{sides[view.turn].name} está decidindo.</p>
            )}
            {mine !== null &&
              (picked === null ? (
                <p className="mu">
                  Toque numa carta sua para trocar{sina !== undefined && ' gastando Sina'}.
                </p>
              ) : (
                <button
                  type="button"
                  className="bt justify-self-start"
                  disabled={sina === 0}
                  onClick={() => {
                    act({ kind: 'trocar', index: picked });
                    onSwap?.();
                    setPicked(null);
                  }}
                >
                  {sina === undefined
                    ? 'Puxar outra carta'
                    : sina > 0
                      ? 'Gastar Sina e puxar outra'
                      : 'Sem Sina para trocar'}
                </button>
              ))}
          </>
        )}
        {phase === 'revelado' && (
          <>
            <h2>
              {winner === null
                ? 'Empate'
                : winner === mine
                  ? 'Você foi mais rápido'
                  : `${sides[winner].name} foi mais rápido`}
            </h2>
            <p>
              {winner === null
                ? 'As mãos se igualam. O livro não resolve esse caso: decidam com o Juiz.'
                : `${name(otherSide(winner))} leva o tiro e risca ${mine === otherSide(winner) ? hurt : bet} de Vida.`}
              {nursed && ' A Enfermeira impede a morte.'}
            </p>
            {cancelled ? (
              <p className="mu">As duas mãos chamaram a mesma Presença. Elas se anulam.</p>
            ) : (
              presences.map((suit, index) => {
                const one = suit && PRESENCES[suit];
                const side: DuelSide = index === 0 ? 0 : 1;
                return (
                  one && (
                    <div className="prs" key={index}>
                      <b>
                        {suit}
                        {'\uFE0E'} {one.name}
                      </b>
                      <small>
                        {name(side)}, {side === winner ? 'vencendo' : 'perdendo'}. Representa{' '}
                        {one.stands}.
                      </small>
                      <p>{side === winner ? one.won : one.lost}</p>
                    </div>
                  )
                );
              })
            )}
          </>
        )}
        {folded !== null && (
          <>
            <h2>{name(folded)} desistiu</h2>
            {phase === 'desistiu' ? (
              mine === otherSide(folded) ? (
                <>
                  <p>O que você faz?</p>
                  <div className="acs">
                    <button
                      type="button"
                      className="bt cmp"
                      onClick={() => act({ kind: 'atirar' })}
                    >
                      Atirar mesmo assim
                    </button>
                    <button type="button" className="bt" onClick={() => act({ kind: 'poupar' })}>
                      Poupar
                    </button>
                  </div>
                </>
              ) : (
                <p>{sides[otherSide(folded)].name} decide se atira ou poupa.</p>
              )
            ) : (
              <p>
                {phase === 'atirou'
                  ? `${name(otherSide(folded))} atirou mesmo assim: quem desistiu cai, com 1 de Vida e a honra manchada.`
                  : `${name(otherSide(folded))} poupou. Quem desistiu sai vivo, mas com a honra manchada.`}
              </p>
            )}
          </>
        )}
        {(phase === 'revelado' || phase === 'atirou' || phase === 'poupou') &&
          outcome({
            won: folded === null ? winner === mine || winner === null : folded !== mine,
            hurt,
            folded: folded !== null && folded === mine,
            shot: phase === 'atirou',
          })}
      </div>
    </div>
  );
}
