import {
  err,
  FRIEND_INVITE_MS,
  inviteFor,
  MAX_FRIEND_REQUESTS,
  MAX_FRIENDS,
  ok,
  roleOf,
  type CampaignRepository,
  type DeviceRepository,
  type Friend,
  type FriendInvite,
  type FriendRepository,
  type FriendSelf,
  type FriendTable,
  type Issue,
  type Result,
} from '@tabula/domain';
import {
  friendCode,
  friendTableId,
  generateFriendKeys,
  inboxOf,
  newPresenceKeys,
  openLetter,
  openPresence,
  openRequest,
  pairBoxes,
  parseShortCode,
  postAddress,
  presenceKeyOf,
  sealLetter,
  sealPresence,
  sealRequest,
  type FriendLetter,
  type FriendRequest,
  type PairBoxes,
  type PostEvent,
  type PostOffice,
} from '@tabula/sync';
import type { LiveSessionManager } from './live-session';
import type { Clock, IdGenerator } from './sheets';

/** De quanto em quanto tempo o app diz aos amigos que está aberto (ms). */
export const HEARTBEAT_MS = 2 * 60_000;
/** Pedidos e bilhetes são mandados de novo depois disto: os relays podem apagar os antigos. */
const REFRESH_MS = 3 * 24 * 60 * 60_000;
/** Espera um pouco antes de avisar a mudança de mesa (jogadores entrando um atrás do outro). */
const TABLE_DELAY_MS = 1_500;
const MAX_HANDLED = 500;
const MAX_OUTBOX = 200;

const failure = (code: string, message: string): { ok: false; error: Issue } =>
  err({ code, path: [], message });

/** O convite que chegou, para avisar na tela. */
export interface InviteNotice {
  friend: Friend;
  invite: FriendInvite;
}

/**
 * Amigos, sem conta nem servidor do projeto. Cada aparelho tem um par de chaves; o código de
 * amigo é um resumo da pública. Pedidos, convites e presença vão cifrados por caixas nos relays
 * públicos (ver `@tabula/sync`, `friends/`).
 *
 * Nada acontece na rede até a pessoa abrir a página Amigos e dar um nome: só então o aparelho
 * ganha as chaves. A partir daí, o app se liga aos relays sempre que abre.
 */
export class FriendsService {
  private office: PostOffice | null = null;
  private self: FriendSelf | null = null;
  private code = '';
  /** Quem assina cada caixa acompanhada: de que amigo é, e o que tem nela. */
  private authors = new Map<string, { code: string; letter: boolean }>();
  private readonly boxes = new Map<string, PairBoxes | null>();
  /** Uma coisa de cada vez: mensagens que chegam e ações da pessoa não se atropelam. */
  private queue: Promise<unknown> = Promise.resolve();
  private readonly posting = new Set<Promise<void>>();
  /** A última hora usada em cada caixa. */
  private readonly times = new Map<string, number>();
  private goodbye: PostEvent | null = null;
  private table: { key: string; value: FriendTable | undefined } = { key: '', value: undefined };
  private tableTimer: ReturnType<typeof setTimeout> | undefined;
  private beatTimer: ReturnType<typeof setInterval> | undefined;
  private stopSession: (() => void) | undefined;
  private readonly inviteListeners = new Set<(notice: InviteNotice) => void>();

  constructor(
    private readonly friends: FriendRepository,
    private readonly device: DeviceRepository,
    private readonly campaigns: CampaignRepository,
    private readonly session: Pick<LiveSessionManager, 'subscribe' | 'getSnapshot'>,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly createOffice: () => PostOffice,
  ) {}

  // -------------------------------------------------------------------------------------------
  // Ligar e desligar

  /** Ao abrir o app: liga só se a pessoa já usa os amigos. */
  async start(): Promise<void> {
    const self = await this.friends.getSelf();
    if (self) await this.connect(self);
  }

  /** Primeira vez: cria as chaves deste aparelho. */
  async signUp(name: string): Promise<void> {
    await this.device.setDisplayName(name);
    if (!(await this.friends.getSelf())) {
      await this.friends.saveSelf({
        ...generateFriendKeys(),
        presence: newPresenceKeys(),
        name,
        handled: [],
        outbox: [],
      });
    }
    await this.start();
  }

  /** O código deste aparelho, ou `null` para quem nunca usou os amigos. */
  async myCode(): Promise<string | null> {
    const self = await this.friends.getSelf();
    return self ? friendCode(self.publicKey) : null;
  }

  private async connect(self: FriendSelf): Promise<void> {
    if (this.office) return;
    this.self = self;
    this.code = friendCode(self.publicKey) ?? '';
    this.office = this.createOffice();
    this.beatTimer = setInterval(() => void this.run(() => this.beat()), HEARTBEAT_MS);
    this.stopSession = this.session.subscribe(() => this.noticeTable());
    await this.run(async () => {
      await this.watch(true);
      for (const event of self.outbox) this.send(event);
      await this.readTable();
      await this.refresh();
      await this.beat();
    });
  }

  /** O app está fechando: avisa já, sem esperar. */
  leave(): void {
    if (this.goodbye) this.office?.sendNow(this.goodbye);
  }

  /** O app voltou para a tela: reconecta sem esperar. */
  wake(): void {
    if (!this.office) return;
    this.office.wake();
    void this.run(() => this.beat());
  }

  stop(): void {
    clearInterval(this.beatTimer);
    clearTimeout(this.tableTimer);
    this.stopSession?.();
    this.office?.close();
    this.office = null;
  }

  /** Espera tudo o que está em andamento (testes). */
  async settled(): Promise<void> {
    await this.queue;
    await Promise.all(this.posting);
  }

  onInvite(listener: (notice: InviteNotice) => void): () => void {
    this.inviteListeners.add(listener);
    return () => this.inviteListeners.delete(listener);
  }

  // -------------------------------------------------------------------------------------------
  // O que a pessoa faz

  /** Manda um pedido a quem tem este código (ou aceita, se essa pessoa já tinha pedido). */
  add(input: string): Promise<Result<Friend, Issue>> {
    return this.run(async () => {
      const code = parseShortCode(input);
      if (!code) return failure('codigo-invalido', 'O código tem 20 letras e números.');
      if (!this.self) return failure('sem-chave', 'Dê um nome antes de adicionar amigos.');
      if (code === this.code) return failure('proprio-codigo', 'Este é o seu próprio código.');
      const existing = await this.friends.get(code);
      if (existing?.status === 'amigo') {
        return failure('ja-e-amigo', 'Esta pessoa já está na sua lista.');
      }
      if (existing?.status === 'enviado') {
        return failure('ja-pedido', 'Você já mandou um pedido para este código.');
      }
      if (existing?.status === 'recebido') return ok(await this.befriend(existing));
      if ((await this.friends.list()).length >= MAX_FRIENDS) {
        return failure('lista-cheia', `A lista vai até ${MAX_FRIENDS} pessoas.`);
      }
      const now = this.clock.now();
      const friend: Friend = {
        code,
        status: 'enviado',
        since: now,
        requestId: this.ids.newId(),
        sentAt: now,
      };
      await this.friends.save(friend);
      await this.ask(friend);
      return ok(friend);
    });
  }

  accept(code: string): Promise<void> {
    return this.run(async () => {
      const friend = await this.friends.get(code);
      if (friend?.status === 'recebido') await this.befriend(friend);
    });
  }

  /** Quem pediu não fica sabendo. */
  refuse(code: string): Promise<void> {
    return this.run(async () => {
      const friend = await this.friends.get(code);
      if (friend?.status !== 'recebido') return;
      await this.handled(friend.requestId);
      await this.friends.delete(code);
    });
  }

  /** Desiste de um pedido mandado. */
  cancel(code: string): Promise<void> {
    return this.run(async () => {
      const friend = await this.friends.get(code);
      if (friend?.status !== 'enviado') return;
      await this.friends.delete(code);
      await this.ask(friend, true);
    });
  }

  async rename(code: string, nickname: string): Promise<void> {
    await this.friends.update(code, { nickname: nickname.trim().slice(0, 100) || undefined });
  }

  remove(code: string): Promise<void> {
    return this.run(async () => {
      const friend = await this.friends.get(code);
      if (friend?.status !== 'amigo') return;
      await this.friends.delete(code);
      await this.part(friend);
    });
  }

  /** Bloqueado: os pedidos dele não aparecem mais. Ele não fica sabendo. */
  block(code: string): Promise<void> {
    return this.run(async () => {
      const friend = await this.friends.get(code);
      if (!friend || friend.status === 'bloqueado') return;
      const { since, requestId, name, nickname } = friend;
      await this.friends.save({ code, status: 'bloqueado', since, requestId, name, nickname });
      await this.handled(requestId);
      if (friend.status === 'amigo') await this.part(friend);
    });
  }

  unblock(code: string): Promise<void> {
    return this.run(async () => {
      if ((await this.friends.get(code))?.status === 'bloqueado') await this.friends.delete(code);
    });
  }

  /** O Mestre chama um amigo para a campanha. Com o app fechado, ele recebe quando abrir. */
  invite(code: string, campaignId: string): Promise<Result<void, Issue>> {
    return this.run(async () => {
      const friend = await this.friends.get(code);
      const campaign = await this.campaigns.get(campaignId);
      if (friend?.status !== 'amigo' || !campaign?.gmKey) {
        return failure('convite-impossivel', 'Não foi possível convidar.');
      }
      if (roleOf(campaign, await this.device.getDeviceId()) !== 'mestre') {
        return failure('nao-e-mestre', 'Só o Mestre convida para a campanha.');
      }
      const sent = { id: this.ids.newId(), at: this.clock.now(), invite: inviteFor(campaign) };
      const updated = await this.friends.update(code, { sent });
      if (updated) await this.write(updated);
      return ok(undefined);
    });
  }

  /** "Agora não", ou já entrou: o convite sai do Início. */
  answerInvite(code: string): Promise<void> {
    return this.run(async () => {
      const received = (await this.friends.get(code))?.received;
      if (received) await this.friends.update(code, { received: { ...received, answered: true } });
    });
  }

  /** Entrou na campanha: os convites para ela já não servem. */
  async answerCampaign(campaignId: string): Promise<void> {
    for (const { code, received } of await this.friends.list()) {
      if (received?.invite.campaignId === campaignId) await this.answerInvite(code);
    }
  }

  // -------------------------------------------------------------------------------------------
  // O que chega

  private receive(event: PostEvent): Promise<void> {
    return this.run(async () => {
      const author = this.authors.get(event.pubkey);
      if (!author) {
        const request = await openRequest(this.code, event);
        if (request) await this.receiveRequest(request);
        return;
      }
      const friend = await this.friends.get(author.code);
      if (friend?.status !== 'amigo' || !friend.key) return;
      if (author.letter) {
        const boxes = this.boxesOf(friend.key);
        const letter = boxes && (await openLetter(boxes, event));
        if (letter) await this.receiveLetter(friend, letter);
      } else if (friend.presenceKey) {
        const presence = await openPresence(friend.presenceKey, event);
        if (presence && presence.at > (friend.presence?.at ?? 0)) {
          await this.friends.update(friend.code, { presence });
        }
      }
    });
  }

  private async receiveRequest(request: FriendRequest): Promise<void> {
    const { code, id, key, name, at } = request;
    if (code === this.code) return;
    const existing = await this.friends.get(code);
    if (existing?.status === 'bloqueado') return;
    // Um relay atrasado ainda tem a mensagem anterior.
    if (at <= (existing?.heardAt ?? 0)) return;

    if (request.type === 'cancelado') {
      await this.handled(id);
      if (existing?.status === 'recebido') await this.friends.delete(code);
      return;
    }
    if (request.type === 'aceite') {
      if (existing?.status !== 'enviado' || existing.requestId !== id) return;
      await this.handled(id);
      await this.welcome({ ...existing, name, key, bond: request.bond, heardAt: at });
      return;
    }

    if (this.self?.handled.includes(id)) return;
    const asked = { name, key, requestId: id, heardAt: at };
    if (existing?.status === 'enviado') {
      // Os dois pediram ao mesmo tempo: já são amigos. A amizade leva o menor dos dois IDs,
      // para os dois lados chegarem ao mesmo sem combinar.
      await this.handled(id);
      const bond = [id, existing.requestId].sort()[0];
      await this.answer({ ...existing, ...asked, bond });
      return;
    }
    if (existing?.status === 'amigo') {
      // Ela perdeu a lista (ou desfez a amizade e voltou atrás): continua amiga.
      await this.handled(id);
      await this.answer({ ...existing, ...asked, bond: id, letterAt: undefined });
      return;
    }
    const waiting = (await this.friends.list()).filter((f) => f.status === 'recebido').length;
    if (!existing && waiting >= MAX_FRIEND_REQUESTS) return;
    await this.friends.save({ code, status: 'recebido', since: at, ...asked });
  }

  private async receiveLetter(friend: Friend, letter: FriendLetter): Promise<void> {
    if (letter.bond !== friend.bond || letter.at <= (friend.letterAt ?? 0)) return;
    if (letter.gone) {
      await this.friends.delete(friend.code);
      await this.renewPresence();
      return;
    }
    const recent = this.clock.now() - (letter.invite?.at ?? 0) < FRIEND_INVITE_MS;
    const invite = recent ? letter.invite : undefined;
    const isNew = invite !== undefined && invite.id !== friend.received?.id;
    const updated = await this.friends.update(friend.code, {
      name: letter.name,
      letterAt: letter.at,
      confirmed: true,
      presenceKey: letter.presence,
      received: isNew ? invite : invite && friend.received,
    });
    await this.watch();
    if (isNew && updated) {
      for (const listener of this.inviteListeners) listener({ friend: updated, invite });
    }
  }

  // -------------------------------------------------------------------------------------------
  // O que sai

  private befriend(friend: Friend): Promise<Friend> {
    return this.handled(friend.requestId).then(() =>
      this.answer({ ...friend, bond: friend.requestId }),
    );
  }

  /** Aceita o pedido `requestId` e começa a amizade. */
  private async answer(friend: Friend): Promise<Friend> {
    const started = await this.welcome(friend);
    await this.ask(started);
    return started;
  }

  private async welcome(friend: Friend): Promise<Friend> {
    const started: Friend = {
      ...friend,
      status: 'amigo',
      since: this.clock.now(),
      confirmed: false,
    };
    await this.friends.save(started);
    await this.write(started);
    await this.watch();
    await this.beat();
    return started;
  }

  /** Deixa na caixa da pessoa o pedido, o aceite do pedido dela ou a desistência. */
  private async ask(friend: Friend, canceled = false): Promise<void> {
    if (!this.self) return;
    const { code, requestId: id, bond } = friend;
    const body = canceled
      ? ({ type: 'cancelado', id } as const)
      : bond
        ? ({ type: 'aceite', id, bond } as const)
        : ({ type: 'pedido', id } as const);
    const about = { name: this.self.name, at: this.nextTime(`pedido ${code}`) };
    await this.post(await sealRequest(this.self, code, body, about));
  }

  /** O bilhete para um amigo: sempre o estado atual inteiro. */
  private async write(friend: Friend, gone = false): Promise<void> {
    const boxes = friend.key && this.boxesOf(friend.key);
    if (!this.self || !boxes || !friend.bond) return;
    const at = this.nextTime(`bilhete ${friend.code}`, friend.sentAt);
    const base = { bond: friend.bond, at, name: this.self.name };
    const { sent } = friend;
    const invite = sent && at - sent.at < FRIEND_INVITE_MS ? { invite: sent } : {};
    const letter: FriendLetter = gone
      ? { ...base, gone }
      : { ...base, presence: presenceKeyOf(this.self.presence), ...invite };
    if (!gone) await this.friends.update(friend.code, { sentAt: at });
    await this.post(await sealLetter(boxes, letter));
  }

  /** Fim da amizade: avisa o app da pessoa e deixa de mostrar a presença a ela. */
  private async part(friend: Friend): Promise<void> {
    await this.write(friend, true);
    await this.renewPresence();
  }

  private async renewPresence(): Promise<void> {
    const presence = newPresenceKeys();
    await this.changeSelf((self) => ({ ...self, presence }));
    for (const friend of await this.friends.list()) {
      if (friend.status === 'amigo') await this.write(friend);
    }
    await this.watch();
    await this.beat();
  }

  /** Manda de novo o que está velho e, se o nome mudou nos ajustes, o novo nome. */
  private async refresh(): Promise<void> {
    if (!this.self) return;
    const now = this.clock.now();
    const name = (await this.device.getDisplayName())?.trim();
    const renamed = Boolean(name) && name !== this.self.name;
    if (name && renamed) await this.changeSelf((self) => ({ ...self, name }));
    for (const friend of await this.friends.list()) {
      if (!renamed && now - (friend.sentAt ?? 0) < REFRESH_MS) continue;
      if (friend.status === 'enviado') {
        await this.ask(friend);
        await this.friends.update(friend.code, { sentAt: now });
      } else if (friend.status === 'amigo') {
        if (!friend.confirmed) await this.ask(friend);
        await this.write(friend);
      }
    }
  }

  /** "Estou no app", e a mesa em que estou. */
  private async beat(): Promise<void> {
    if (!this.self || !this.office) return;
    const name = (await this.device.getDisplayName())?.trim();
    if (name && name !== this.self.name) await this.refresh();
    if (!(await this.friends.list()).some((friend) => friend.status === 'amigo')) {
      this.goodbye = null;
      return;
    }
    const { presence } = this.self;
    const { value: table } = this.table;
    const at = this.nextTime('presenca');
    this.goodbye = await sealPresence(presence, {
      at: this.nextTime('presenca'),
      online: false,
    });
    this.office.sendNow(
      await sealPresence(presence, { at, online: true, ...(table && { table }) }),
    );
  }

  private noticeTable(): void {
    clearTimeout(this.tableTimer);
    this.tableTimer = setTimeout(
      () =>
        void this.run(async () => {
          if (await this.readTable()) await this.beat();
        }),
      TABLE_DELAY_MS,
    );
  }

  /** @returns se a mesa mudou desde a última vez. */
  private async readTable(): Promise<boolean> {
    const live = this.session.getSnapshot();
    const campaignId =
      live.kind === 'mestre' || (live.kind === 'jogador' && live.status.state === 'conectado')
        ? live.campaignId
        : undefined;
    const players =
      live.kind === 'mestre' ? live.players.filter((p) => p.online).length : undefined;
    const key = campaignId ? `${campaignId} ${players ?? ''}` : '';
    if (key === this.table.key) return false;
    const campaign = campaignId ? await this.campaigns.get(campaignId) : undefined;
    this.table = {
      key,
      value: campaign && {
        id: friendTableId(campaign.id),
        name: campaign.name,
        ...(players !== undefined && { players }),
      },
    };
    return true;
  }

  // -------------------------------------------------------------------------------------------
  // Apoio

  private run<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(task);
    this.queue = result.catch((error: unknown) => console.error('Falha nos amigos', error));
    return result;
  }

  /** Guarda e manda: sem internet, ou se o app fechar agora, sai na próxima vez que abrir. */
  private async post(event: PostEvent): Promise<void> {
    const address = postAddress(event);
    await this.changeSelf((self) => ({
      ...self,
      outbox: [...self.outbox.filter((other) => postAddress(other) !== address), event].slice(
        -MAX_OUTBOX,
      ),
    }));
    this.send(event);
  }

  private send(event: PostEvent): void {
    const sending = (async () => {
      if (!(await this.office?.publish(event))) return;
      await this.changeSelf((self) => ({
        ...self,
        outbox: self.outbox.filter((other) => other.id !== event.id),
      }));
    })().catch((error: unknown) => console.error('Falha ao mandar aos amigos', error));
    this.posting.add(sending);
    void sending.finally(() => this.posting.delete(sending));
  }

  private async changeSelf(change: (self: FriendSelf) => FriendSelf): Promise<void> {
    await this.friends.updateSelf((current) => {
      this.self = change(current);
      return this.self;
    });
  }

  private handled(id: string): Promise<void> {
    return this.changeSelf((self) => ({
      ...self,
      handled: [...self.handled.filter((other) => other !== id), id].slice(-MAX_HANDLED),
    }));
  }

  /** Os relays comparam a hora em segundos: cada mensagem é mais nova que a anterior da caixa. */
  private nextTime(box: string, last = 0): number {
    const at = Math.max(this.clock.now(), Math.max(last, this.times.get(box) ?? 0) + 1_000);
    this.times.set(box, at);
    return at;
  }

  private boxesOf(key: string): PairBoxes | null {
    const known = this.boxes.get(key);
    if (known !== undefined) return known;
    const boxes = this.self && pairBoxes(this.self, key);
    this.boxes.set(key, boxes);
    return boxes;
  }

  /** Acompanha a própria caixa de pedidos e as dos amigos. Só refaz se algo mudou. */
  private async watch(first = false): Promise<void> {
    const authors = new Map<string, { code: string; letter: boolean }>();
    for (const friend of await this.friends.list()) {
      if (friend.status !== 'amigo' || !friend.key) continue;
      const boxes = this.boxesOf(friend.key);
      if (boxes) authors.set(boxes.author, { code: friend.code, letter: true });
      if (friend.presenceKey) {
        authors.set(friend.presenceKey.author, { code: friend.code, letter: false });
      }
    }
    const same =
      authors.size === this.authors.size && [...authors.keys()].every((a) => this.authors.has(a));
    this.authors = authors;
    if (same && !first) return;
    this.office?.watch(
      [
        { box: inboxOf(this.code) },
        ...(authors.size > 0 ? [{ authors: [...authors.keys()] }] : []),
      ],
      (event) => void this.receive(event),
    );
  }
}
