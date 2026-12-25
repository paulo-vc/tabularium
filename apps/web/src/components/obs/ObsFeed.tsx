import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useServices } from '@/app/services-context';
import type { LiveSession } from '@/app/live-session';
import { firstResource, seatOrder } from '@/components/live/RoundTable';
import { useLiveSession } from '@/components/live/use-live-session';
import {
  chosenScene,
  obsRoll,
  obsTurns,
  openObsChannel,
  type ObsCharacter,
  type ObsMessage,
  type ObsRoll,
  type ObsScene,
} from '@/lib/obs';
import { isDesktopApp } from '@/lib/open-external';
import { useObsSettings } from './use-obs-settings';

type GameMasterSession = Extract<LiveSession, { kind: 'mestre' }>;

/** Manda à janela do OBS o que a mesa vê. Sem a janela aberta, não faz nada. */
export function ObsFeed() {
  return isDesktopApp() ? <Feed /> : null;
}

function Feed() {
  const live = useLiveSession();
  const [open, setOpen] = useState(false);
  // Conta as vezes que a janela abriu: recarregada, ela pede a cena de novo.
  const [asked, setAsked] = useState(0);
  const send = useRef<(message: ObsMessage) => void>(() => undefined);
  useEffect(() => {
    const channel = openObsChannel((message) => {
      if (message.type === 'fechada') setOpen(false);
      if (message.type !== 'pronta') return;
      setOpen(true);
      setAsked((times) => times + 1);
    });
    send.current = channel.send;
    // O app recarregou com a janela já aberta.
    channel.send({ type: 'ola' });
    return () => {
      send.current = () => undefined;
      channel.close();
    };
  }, []);

  if (!open) return null;
  const show = (scene: ObsScene) => send.current({ type: 'cena', scene });
  return live.kind === 'mestre' ? (
    <Table key={`${live.campaignId} ${asked}`} live={live} show={show} />
  ) : (
    <Scene key={asked} scene={EMPTY} show={show} />
  );
}

const EMPTY = { group: [], turns: [], roll: null };

function Table({ live, show }: { live: GameMasterSession; show: (scene: ObsScene) => void }) {
  const { session, catalog, campaignRepository } = useServices();
  const compiled = useLiveQuery(async () => {
    const campaign = await campaignRepository.get(live.campaignId);
    const template = campaign && (await catalog.get(campaign.templateRef.id));
    return template && catalog.compile(template);
  }, [catalog, campaignRepository, live.campaignId]);

  const [roll, setRoll] = useState<ObsRoll | null>(null);
  const players = useRef(live.players);
  useEffect(() => {
    players.current = live.players;
  }, [live.players]);
  useEffect(() => {
    const stops = [session.onRoll, session.onOwnRoll].map((listen) =>
      listen.call(session, (entry) => {
        const author = players.current.find((player) => player.userId === entry.authorId);
        const shown = obsRoll(entry, author?.sheet?.name);
        if (shown) setRoll(shown);
      }),
    );
    return () => stops.forEach((stop) => stop());
  }, [session]);

  const scene = useMemo(
    () => ({
      group: seatOrder(live.players)
        .filter((player) => player.online)
        .map((player): ObsCharacter => {
          const life = firstResource(compiled, player);
          return {
            id: player.sheetId,
            name: player.sheet?.name ?? player.displayName,
            portrait: player.sheet?.portrait?.src,
            life:
              life?.max !== undefined && life.max > 0
                ? Math.max(0, Math.min(1, life.current / life.max))
                : undefined,
          };
        }),
      turns: obsTurns(live.initiative),
      roll,
    }),
    [compiled, live.players, live.initiative, roll],
  );
  return <Scene scene={scene} show={show} />;
}

/** Manda a cena quando ela muda de verdade: os retratos pesam. */
function Scene({
  scene,
  show,
}: {
  scene: Omit<ObsScene, 'background'>;
  show: (scene: ObsScene) => void;
}) {
  const settings = useObsSettings();
  const sent = useRef('');
  useEffect(() => {
    const next = chosenScene(scene, settings);
    const text = JSON.stringify(next);
    if (text === sent.current) return;
    sent.current = text;
    show(next);
  }, [scene, settings, show]);
  return null;
}
