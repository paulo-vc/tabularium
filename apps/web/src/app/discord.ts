import {
  canceledMessage,
  err,
  ok,
  parseWebhookUrl,
  scheduledMessage,
  SESSION_SPAN_MS,
  startedMessage,
  testMessage,
  type CampaignRepository,
  type DiscordChoices,
  type DiscordMessage,
  type DiscordNotices,
  type DiscordRepository,
  type Issue,
  type Result,
  type SessionDate,
} from '@tabula/domain';
import type { WebhookSender } from '@/lib/discord-http';
import type { Clock } from './sheets';

/**
 * Avisos das sessões num canal do Discord. O app do Mestre manda direto, sem servidor no meio.
 * Um aviso que falha não atrapalha a mesa: quem escuta `onFailure` conta ao Mestre.
 */
export class DiscordService {
  private readonly listeners = new Set<(problem: Issue) => void>();

  constructor(
    private readonly notices: DiscordRepository,
    private readonly campaigns: CampaignRepository,
    private readonly send: WebhookSender,
    private readonly clock: Clock,
  ) {}

  get(campaignId: string): Promise<DiscordNotices | undefined> {
    return this.notices.get(campaignId);
  }

  onFailure(listener: (problem: Issue) => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  /** Liga os avisos. Só guarda o endereço se a mensagem de teste chegou ao canal. */
  async connect(
    campaignId: string,
    address: string,
    choices: DiscordChoices,
  ): Promise<Result<void, Issue>> {
    const url = parseWebhookUrl(address);
    if (!url) {
      return err({
        code: 'webhook-invalido',
        path: [],
        message: 'Cole o endereço que começa com https://discord.com/api/webhooks/.',
      });
    }
    const sent = await this.sendTest(campaignId, url);
    if (sent.ok) await this.notices.save({ campaignId, url, ...choices });
    return sent;
  }

  async test(campaignId: string): Promise<Result<void, Issue>> {
    const notices = await this.notices.get(campaignId);
    return notices ? this.sendTest(campaignId, notices.url) : ok(undefined);
  }

  async choose(campaignId: string, choices: Partial<DiscordChoices>): Promise<void> {
    const notices = await this.notices.get(campaignId);
    if (notices) await this.notices.save({ ...notices, ...choices });
  }

  disconnect(campaignId: string): Promise<void> {
    return this.notices.deleteCampaign(campaignId);
  }

  /** O Mestre marcou uma sessão ou mudou uma que era `before`. */
  scheduled(campaignId: string, session: SessionDate, before?: SessionDate): Promise<void> {
    return this.announce(campaignId, 'scheduled', (name) =>
      scheduledMessage(name, session, before, this.clock.now()),
    );
  }

  canceled(campaignId: string, session: SessionDate): Promise<void> {
    return this.announce(campaignId, 'canceled', (name) =>
      canceledMessage(name, session, this.clock.now()),
    );
  }

  /** O Mestre abriu a mesa. Fechar e abrir no mesmo dia de jogo não avisa de novo. */
  started(campaignId: string): Promise<void> {
    return this.announce(campaignId, 'started', (name, { startedAt }) =>
      startedAt !== undefined && this.clock.now() - startedAt < SESSION_SPAN_MS
        ? null
        : startedMessage(name),
    );
  }

  private async announce(
    campaignId: string,
    kind: keyof DiscordChoices,
    write: (campaign: string, notices: DiscordNotices) => DiscordMessage | null,
  ): Promise<void> {
    const notices = await this.notices.get(campaignId);
    const campaign = await this.campaigns.get(campaignId);
    if (!notices?.[kind] || !campaign) return;
    const message = write(campaign.name, notices);
    if (!message) return;
    const sent = await this.send(notices.url, message);
    if (!sent.ok) {
      for (const listener of this.listeners) listener(sent.error);
    } else if (kind === 'started') {
      // Lê de novo: o Mestre pode ter mudado as escolhas, ou desligado, durante o envio.
      const current = await this.notices.get(campaignId);
      if (current) await this.notices.save({ ...current, startedAt: this.clock.now() });
    }
  }

  private async sendTest(campaignId: string, url: string): Promise<Result<void, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    return this.send(url, testMessage(campaign?.name ?? 'sua campanha'));
  }
}
