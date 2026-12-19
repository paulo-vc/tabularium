import {
  canEditMuralCard,
  EMPTY_MURAL,
  MURAL_CARD_LIMIT,
  MURAL_IMAGE_LIMIT,
  MURAL_REMOVED_LIMIT,
  MURAL_THREAD_LIMIT,
  type Mural,
  type MuralCard,
  type MuralThread,
} from './schema';

const threadKey = ({ a, b }: Pick<MuralThread, 'a' | 'b'>) => `${a} ${b}`;
const content = ({ kind, title, text, image, document, source }: MuralCard) =>
  JSON.stringify([kind, title, text, image, document, source]);

/** Vale a mudança mais nova; no empate, a mesma em todos os aparelhos. */
const wins = (at: number, than: number, value: string, other: string) =>
  at > than || (at === than && value > other);

const place = ({ spot }: MuralCard) => `${spot.x} ${spot.y}`;

/** Junta duas versões de um cartão. @returns `mine`, a mesma, se `theirs` não traz nada novo. */
function mergeCard(mine: MuralCard, theirs: MuralCard): MuralCard {
  const edited = wins(theirs.editedAt, mine.editedAt, content(theirs), content(mine));
  const moved = wins(theirs.movedAt, mine.movedAt, place(theirs), place(mine));
  if (!edited && !moved) return mine;
  const { id, author, createdAt } = mine;
  return {
    ...(edited ? theirs : mine),
    id,
    author,
    createdAt,
    spot: moved ? theirs.spot : mine.spot,
    movedAt: moved ? theirs.movedAt : mine.movedAt,
  };
}

const threadValue = ({ cut, label }: MuralThread) => (cut ? '\uffff' : (label ?? ''));
const mergeThread = (mine: MuralThread, theirs: MuralThread) =>
  wins(theirs.at, mine.at, threadValue(theirs), threadValue(mine)) ? theirs : mine;

/**
 * Junta o que chegou ao mural daqui. A ordem em que as mudanças chegam não importa: todos os
 * aparelhos terminam iguais. @returns o mesmo mural se nada mudou.
 */
export function mergeMural(mine: Mural, theirs: Mural): Mural {
  const known = new Set(mine.removed);
  const gone = theirs.removed.filter((id) => !known.has(id));
  for (const id of gone) known.add(id);

  const cards = new Map(mine.cards.map((card) => [card.id, card]));
  let changed = gone.length > 0;
  for (const id of gone) cards.delete(id);
  for (const card of theirs.cards) {
    if (known.has(card.id)) continue;
    const current = cards.get(card.id);
    if (!current && cards.size >= MURAL_CARD_LIMIT) continue;
    const next = current ? mergeCard(current, card) : card;
    if (next === current) continue;
    cards.set(card.id, next);
    changed = true;
  }

  const threads = new Map(mine.threads.map((thread) => [threadKey(thread), thread]));
  for (const thread of theirs.threads) {
    if (known.has(thread.a) || known.has(thread.b)) continue;
    const current = threads.get(threadKey(thread));
    if (!current && threads.size >= MURAL_THREAD_LIMIT) continue;
    const next = current ? mergeThread(current, thread) : thread;
    if (next === current) continue;
    threads.set(threadKey(thread), next);
    changed = true;
  }
  if (!changed) return mine;
  return {
    cards: [...cards.values()],
    threads: [...threads.values()].filter(({ a, b }) => !known.has(a) && !known.has(b)),
    removed: [...mine.removed, ...gone].slice(-MURAL_REMOVED_LIMIT),
  };
}

/** O que `to` tem de novo para quem tem `from`: só isso precisa viajar. */
export function muralChanges(from: Mural, to: Mural): Mural {
  const removed = new Set(from.removed);
  const cards = new Map(from.cards.map((card) => [card.id, card]));
  const threads = new Map(from.threads.map((thread) => [threadKey(thread), thread]));
  return {
    cards: to.cards.filter((card) => {
      const current = cards.get(card.id);
      return !removed.has(card.id) && (!current || mergeCard(current, card) !== current);
    }),
    threads: to.threads.filter((thread) => {
      if (removed.has(thread.a) || removed.has(thread.b)) return false;
      const current = threads.get(threadKey(thread));
      return !current || mergeThread(current, thread) !== current;
    }),
    removed: to.removed.filter((id) => !removed.has(id)),
  };
}

export const isEmptyMural = ({ cards, threads, removed }: Mural): boolean =>
  cards.length === 0 && threads.length === 0 && removed.length === 0;

/**
 * Do que um jogador mandou, só o que ele pode mudar: cartões novos no nome dele, o conteúdo dos
 * dele, o lugar de qualquer um e os fios entre cartões que existem. O Mestre confere aqui antes
 * de repassar à mesa.
 */
export function allowedMuralChanges(
  mural: Mural,
  changes: Mural,
  sender: { id: string; name: string },
): Mural {
  const current = new Map(mural.cards.map((card) => [card.id, card]));
  const gone = new Set(mural.removed);
  let images = mural.cards.filter((card) => card.image).length;
  const allowed: Mural = { ...EMPTY_MURAL, cards: [], threads: [] };
  for (const card of changes.cards) {
    const known = current.get(card.id);
    if (gone.has(card.id)) continue;
    const own = known ? known.author.id === sender.id : card.author.id === sender.id;
    if (!known && (!own || current.size >= MURAL_CARD_LIMIT)) continue;
    if (own && card.image && !known?.image && ++images > MURAL_IMAGE_LIMIT) continue;
    const next = own
      ? { ...card, author: known?.author ?? { id: sender.id, name: sender.name } }
      : { ...(known as MuralCard), spot: card.spot, movedAt: card.movedAt };
    current.set(card.id, next);
    allowed.cards.push(next);
  }
  allowed.threads = changes.threads.filter(({ a, b }) => current.has(a) && current.has(b));
  allowed.removed = changes.removed.filter((id) => current.get(id)?.author.id === sender.id);
  return allowed;
}

/** O mural sem este cartão (e sem os fios dele). Nada muda se `userId` não puder tirá-lo. */
export function removeMuralCard(mural: Mural, cardId: string, userId: string, gmId: string): Mural {
  const card = mural.cards.find(({ id }) => id === cardId);
  if (!card || !canEditMuralCard(card, userId, gmId)) return mural;
  return mergeMural(mural, { ...EMPTY_MURAL, removed: [cardId] });
}

/** Põe ou muda o fio entre dois cartões; `null` o corta. */
export function setMuralThread(
  mural: Mural,
  from: string,
  to: string,
  thread: { label?: string } | null,
  now: number,
): Mural {
  const [a, b] = from < to ? [from, to] : [to, from];
  const pinned = (id: string) => mural.cards.some((card) => card.id === id);
  if (a === b || !pinned(a) || !pinned(b)) return mural;
  const current = mural.threads.find((other) => other.a === a && other.b === b);
  if (!thread && (!current || current.cut)) return mural;
  const label = thread?.label?.trim();
  return mergeMural(mural, {
    ...EMPTY_MURAL,
    threads: [
      {
        a,
        b,
        at: Math.max(now, (current?.at ?? 0) + 1),
        ...(thread ? (label ? { label } : {}) : { cut: true }),
      },
    ],
  });
}

/** As imagens que os cartões usam, sem repetir. */
export const muralImages = (mural: Mural) => [
  ...new Map(
    mural.cards.flatMap(({ image }) => (image ? [[image.hash, image] as const] : [])),
  ).values(),
];
