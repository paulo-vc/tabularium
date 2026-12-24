import type { CharacterSheet } from '@tabula/domain';
import { newChallenge, verifyChallenge } from './identity';
import { OfferBox, type OfferedSheet } from './offer-box';
import { decodeMessage, encodeBye, encodeOffer, PROTOCOL_VERSION } from './protocol';
import type { SyncTransport } from './transport';

export interface OffersState {
  connected: boolean;
  /** Conexões diretas que não abriram (rede restritiva). */
  failures: number;
  offers: OfferedSheet[];
}

export interface OfferWatch {
  /** Pega a ficha (`copyId`: o ID da cópia neste aparelho). `null`: outra pessoa a pegou antes, ou o Mestre não respondeu. */
  take(sheetId: string, copyId?: string): Promise<CharacterSheet | null>;
  stop(): void;
}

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
  let gmPeer: string | null = null;
  let failures = 0;
  let stopped = false;

  const publish = () => {
    if (!stopped) onChange({ connected: gmPeer !== null, failures, offers: box.list() });
  };
  const box = new OfferBox(publish);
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
    transport.setSeeking?.(true);
    box.clear();
    publish();
  };

  transport.setSeeking?.(true);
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
        transport.setSeeking?.(false);
        publish();
        return;
      }
      if (peerId !== gmPeer) return;
      if (message.type === 'bye') return leave(peerId);
      if (message.type !== 'offer') return;
      box.receive(message.offer);
    },
  });

  return {
    take(sheetId, copyId) {
      const peer = gmPeer;
      if (stopped || peer === null) return Promise.resolve(null);
      return box.take(sheetId, copyId, (data) => transport.send(peer, data));
    },
    stop() {
      if (stopped) return;
      // A sala pode continuar aberta por um tempo: avisa que saiu.
      if (gmPeer !== null) transport.send(gmPeer, encodeBye());
      stopped = true;
      box.clear();
      void transport.leave();
    },
  };
}
