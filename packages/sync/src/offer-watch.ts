import type { CharacterSheet } from '@tabula/domain';
import { newChallenge, verifyChallenge } from './identity';
import { decodeMessage, encodeBye, encodeOffer, PROTOCOL_VERSION } from './protocol';
import type { SyncTransport } from './transport';

/** Uma ficha que o jogador pode pegar; `mine`: o Mestre a separou para ele. */
export interface OfferedSheet {
  sheet: CharacterSheet;
  mine: boolean;
}

export interface OffersState {
  connected: boolean;
  /** Conexões diretas que não abriram (rede restritiva). */
  failures: number;
  offers: OfferedSheet[];
}

export interface OfferWatch {
  /** Pega a ficha. `null`: outra pessoa a pegou antes, ou o Mestre não respondeu. */
  take(sheetId: string): Promise<CharacterSheet | null>;
  stop(): void;
}

/** Quanto esperar a resposta do Mestre ao pegar uma ficha. */
const TAKE_TIMEOUT_MS = 10_000;

/**
 * Quem ainda não tem ficha não entra na sessão (ver `SessionClient`), mas vê as fichas que o
 * Mestre colocou na mesa enquanto a sessão está aberta. Só vale o Mestre que prova quem é.
 */
export function watchOffers(
  transport: SyncTransport,
  campaign: { id: string; gmId: string; gmKey?: string },
  me: { userId: string; displayName: string },
  onChange: (state: OffersState) => void,
): OfferWatch {
  const challenge = newChallenge();
  const asked = new Set<string>();
  let offers = new Map<string, OfferedSheet>();
  let gmPeer: string | null = null;
  let failures = 0;
  let stopped = false;
  let taking: { sheetId: string; finish: (sheet: CharacterSheet | null) => void } | null = null;

  const publish = () => {
    if (!stopped) onChange({ connected: gmPeer !== null, failures, offers: [...offers.values()] });
  };
  const ask = (peerId: string) =>
    transport.send(
      peerId,
      encodeOffer({
        kind: 'pedir',
        protocol: PROTOCOL_VERSION,
        campaignId: campaign.id,
        ...me,
        challenge,
      }),
    );
  const leave = (peerId: string) => {
    asked.delete(peerId);
    if (peerId !== gmPeer) return;
    gmPeer = null;
    offers = new Map();
    taking?.finish(null);
    publish();
  };

  transport.setHandlers({
    onPeerJoin: ask,
    onPeerLeave: leave,
    onConnectionFailure: () => {
      failures++;
      publish();
    },
    onMessage: (peerId, data) => {
      const message = decodeMessage(data);
      if (!message || stopped) return;
      if (message.type === 'hello') {
        const { hello } = message;
        if (hello.role !== 'mestre' || hello.userId !== campaign.gmId) return;
        if (hello.campaignId !== campaign.id) return;
        if (hello.gmKey === undefined || hello.proof === undefined) {
          // O primeiro pedido pode ter chegado antes de o Mestre escutar: repete uma vez.
          if (!asked.has(peerId)) ask(peerId);
          asked.add(peerId);
          return;
        }
        if (campaign.gmKey !== undefined && campaign.gmKey !== hello.gmKey) return;
        if (!verifyChallenge(hello.gmKey, hello.proof, campaign.id, challenge, campaign.gmId)) {
          return;
        }
        gmPeer = peerId;
        publish();
        return;
      }
      if (peerId !== gmPeer) return;
      if (message.type === 'bye') return leave(peerId);
      if (message.type !== 'offer') return;
      const { offer } = message;
      if (offer.kind === 'ficha') {
        offers.set(offer.sheet.id, { sheet: offer.sheet, mine: offer.mine });
        publish();
      } else if (offer.kind === 'valem') {
        const keep = new Set(offer.ids);
        offers = new Map([...offers].filter(([id]) => keep.has(id)));
        if (taking && !keep.has(taking.sheetId)) taking.finish(null);
        publish();
      } else if (offer.kind === 'entregue' && taking?.sheetId === offer.sheetId) {
        taking.finish(offers.get(offer.sheetId)?.sheet ?? null);
      }
    },
  });

  return {
    take(sheetId) {
      const peer = gmPeer;
      if (stopped || peer === null || taking || !offers.has(sheetId)) return Promise.resolve(null);
      return new Promise((resolve) => {
        const finish = (sheet: CharacterSheet | null) => {
          clearTimeout(timer);
          taking = null;
          resolve(sheet);
        };
        const timer = setTimeout(() => finish(null), TAKE_TIMEOUT_MS);
        taking = { sheetId, finish };
        transport.send(peer, encodeOffer({ kind: 'pegar', sheetId }));
      });
    },
    stop() {
      if (stopped) return;
      // A sala pode continuar aberta por um tempo: avisa que saiu.
      if (gmPeer !== null) transport.send(gmPeer, encodeBye());
      stopped = true;
      taking?.finish(null);
      void transport.leave();
    },
  };
}
