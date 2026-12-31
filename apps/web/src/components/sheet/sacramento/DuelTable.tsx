import {
  dealDuel,
  duelView,
  type Campaign,
  type DuelSide,
  type SheetValues,
  type SystemTemplate,
} from '@tabula/domain';
import { useMemo, useState } from 'react';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { libraryOf } from './book';
import { homebrewText, readCharacter, readHomebrew } from './character';
import { DuelBoard } from './DuelBoard';
import { art, lookOf } from './look';
import { Labeled, Paper, Pick, Stepper } from './parts';
import { sheetOf } from './rules';
import { SACRAMENTO_TEMPLATE_ID } from './template-id';
import './sacramento.css';

const lifeOf = (values: SheetValues) =>
  sheetOf(readCharacter(values), libraryOf(readHomebrew(homebrewText(values)))).life;

/** O duelo do Juiz: põe um NPC, ou dois jogadores, frente a frente na mesa ao vivo. */
export function DuelTable({
  campaign,
  template,
}: {
  campaign: Campaign;
  template: SystemTemplate | undefined;
}) {
  const live = useLiveSession();
  const { session } = useServices();
  const here = live.kind === 'mestre' && live.campaignId === campaign.id;
  const duel = here ? live.duel : null;
  return (
    <div className="sac sac-folha rounded-md" {...lookOf({})}>
      <div className="miolo">
        <div className="tela">
          <Paper label="Duelo">
            {!here ? (
              <div className="dini">
                <img src={art('aco')} alt="" />
                <h2>Duelo</h2>
                <p>Abra a sessão para duelar com um jogador. As cartas aparecem na ficha dele.</p>
              </div>
            ) : duel ? (
              <DuelBoard
                key={duel.id}
                view={duelView(duel, null)}
                mine={
                  duel.sides[0].sheetId === null ? 0 : duel.sides[1].sheetId === null ? 1 : null
                }
                act={(action) => {
                  const side: DuelSide = duel.sides[0].sheetId === null ? 0 : 1;
                  session.playDuel(action, side);
                }}
                outcome={() => null}
              />
            ) : (
              <Challenge campaign={campaign} template={template} />
            )}
            {duel && (
              <button type="button" className="bt mt-3" onClick={() => session.setDuel(null)}>
                Encerrar o duelo
              </button>
            )}
          </Paper>
        </div>
      </div>
    </div>
  );
}

function Challenge({
  campaign,
  template,
}: {
  campaign: Campaign;
  template: SystemTemplate | undefined;
}) {
  const live = useLiveSession();
  const { session } = useServices();
  const players = useMemo(
    () =>
      live.kind === 'mestre'
        ? live.players.flatMap(({ sheetId, sheet, online }) =>
            sheet && online && sheet.templateRef.id === SACRAMENTO_TEMPLATE_ID
              ? [{ id: sheetId, name: sheet.name, life: lifeOf(sheet.values) }]
              : [],
          )
        : [],
    [live],
  );
  const calls = live.kind === 'mestre' ? live.duelCalls : [];
  const people = [...(campaign.bestiary ?? []), ...(template?.bestiary ?? [])];
  const [chosen, setChosen] = useState('');
  const [against, setAgainst] = useState('');
  const [name, setName] = useState('');
  const [life, setLife] = useState(6);
  // Quem pediu vem na frente.
  const player =
    players.find(({ id }) => id === chosen) ??
    players.find(({ id }) => calls.includes(id)) ??
    players[0];
  const rival = players.find(({ id }) => `jogador:${id}` === against && id !== player?.id);
  if (!player)
    return (
      <div className="dini">
        <img src={art('aco')} alt="" />
        <h2>Duelo</h2>
        <p>Nenhum jogador com ficha de Sacramento está na mesa agora.</p>
      </div>
    );
  return (
    <div className="grid gap-3">
      <h2 className="!text-[44px]">Duelo</h2>
      <p>
        Duas cartas para cada um, cinco na mesa. O jogador vê as dele na própria ficha e o resto da
        mesa assiste.
      </p>
      {players
        .filter(({ id }) => calls.includes(id))
        .map((one) => (
          <p key={one.id} role="status" className="fim">
            {one.name} quer duelar.
          </p>
        ))}
      <Labeled label="Quem duela">
        <Pick
          label="Quem duela"
          value={player.id}
          options={players.map((one) => [one.id, `${one.name}, ${one.life} de Vida`] as const)}
          onChange={setChosen}
        />
      </Labeled>
      <Labeled label="Contra">
        <Pick
          label="Contra"
          value={rival ? against : against.startsWith('jogador:') ? '' : against}
          options={[
            ['', 'Um NPC, escrito abaixo'],
            ...people.map((one) => [`npc:${one.id}`, `${one.name}, ${one.hp} de Vida`] as const),
            ...players
              .filter(({ id }) => id !== player.id)
              .map((one) => [`jogador:${one.id}`, `${one.name}, outro jogador`] as const),
          ]}
          onChange={(value) => {
            setAgainst(value);
            const npc = people.find((one) => `npc:${one.id}` === value);
            if (npc) {
              setName(npc.name);
              setLife(npc.hp);
            }
          }}
        />
      </Labeled>
      {!rival && (
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <Labeled label="Nome do NPC">
            <input
              type="text"
              maxLength={100}
              placeholder="Tião Navalha"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Labeled>
          <div>
            <span className="lb">Vida</span>
            <Stepper label="Vida do NPC" value={life} min={1} max={99} onChange={setLife} />
          </div>
        </div>
      )}
      <button
        type="button"
        className="bt cmp"
        disabled={player.life === 0 || rival?.life === 0}
        onClick={() =>
          session.setDuel(
            dealDuel(crypto.randomUUID(), [
              { sheetId: player.id, name: player.name, life: player.life },
              rival
                ? { sheetId: rival.id, name: rival.name, life: rival.life }
                : { sheetId: null, name: name.trim() || 'Desconhecido', life },
            ]),
          )
        }
      >
        {player.life === 0 || rival?.life === 0 ? 'Sem Vida para apostar' : 'Dar as cartas'}
      </button>
    </div>
  );
}
