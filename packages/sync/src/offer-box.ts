import type { CharacterSheet } from '@tabula/domain';
import { encodeOffer, type OfferMessage } from './protocol';

/** Uma ficha que o jogador pode pegar; `mine`: o Mestre a separou para ele. */
export interface OfferedSheet {
  sheet: CharacterSheet;
  mine: boolean;
}

/** Quanto esperar a resposta do Mestre ao pegar uma ficha. */
const TAKE_TIMEOUT_MS = 10_000;

/** As fichas que o Mestre oferece a este jogador e o pedido de uma delas, com ou sem ficha. */
export class OfferBox {
  private offers = new Map<string, OfferedSheet>();
  private taking: { sheetId: string; finish: (sheet: CharacterSheet | null) => void } | null = null;

  constructor(private readonly onChange: () => void) {}

  list(): OfferedSheet[] {
    return [...this.offers.values()];
  }

  /** O que o Mestre (já conferido) mandou. */
  receive(offer: OfferMessage): void {
    if (offer.kind === 'ficha') {
      this.offers.set(offer.sheet.id, { sheet: offer.sheet, mine: offer.mine });
      this.onChange();
    } else if (offer.kind === 'valem') {
      const keep = new Set(offer.ids);
      this.offers = new Map([...this.offers].filter(([id]) => keep.has(id)));
      if (this.taking && !keep.has(this.taking.sheetId)) this.taking.finish(null);
      this.onChange();
    } else if (offer.kind === 'entregue' && this.taking?.sheetId === offer.sheetId) {
      this.taking.finish(this.offers.get(offer.sheetId)?.sheet ?? null);
    }
  }

  /**
   * Pede a ficha; `copyId` é o ID que a cópia terá neste aparelho.
   * @returns `null` se outra pessoa a pegou antes ou se o Mestre não respondeu.
   */
  take(
    sheetId: string,
    copyId: string | undefined,
    send: (data: Uint8Array) => void,
  ): Promise<CharacterSheet | null> {
    if (this.taking || !this.offers.has(sheetId)) return Promise.resolve(null);
    return new Promise((resolve) => {
      const finish = (sheet: CharacterSheet | null) => {
        clearTimeout(timer);
        this.taking = null;
        resolve(sheet);
      };
      const timer = setTimeout(() => finish(null), TAKE_TIMEOUT_MS);
      this.taking = { sheetId, finish };
      send(encodeOffer({ kind: 'pegar', sheetId, ...(copyId !== undefined && { copyId }) }));
    });
  }

  /** O Mestre saiu: nada mais vale. */
  clear(): void {
    this.taking?.finish(null);
    if (this.offers.size === 0) return;
    this.offers = new Map();
    this.onChange();
  }
}
