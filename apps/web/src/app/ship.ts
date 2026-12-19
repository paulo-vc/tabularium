import {
  type CampaignRepository,
  type DeviceRepository,
  type Ship,
  type ShipActor,
  type ShipRepository,
  vaultOf,
} from '@tabula/domain';
import type { Clock, IdGenerator } from './sheets';

/**
 * O navio do bando na cópia deste aparelho. A sessão ao vivo leva as mudanças à mesa, e o Mestre
 * confere de novo quem pode fazer cada uma.
 */
export class ShipService {
  constructor(
    private readonly ships: ShipRepository,
    private readonly campaigns: CampaignRepository,
    private readonly device: DeviceRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  get(campaignId: string): Promise<Ship> {
    return this.ships.get(campaignId);
  }

  /** Aplica uma das mudanças do domínio em nome de quem usa este aparelho. */
  async change(campaignId: string, change: (ship: Ship, actor: ShipActor) => Ship): Promise<Ship> {
    const id = await this.device.getDeviceId();
    const campaign = await this.campaigns.get(campaignId);
    const actor: ShipActor = {
      id,
      gm: campaign?.gmId === id,
      now: this.clock.now(),
      entryId: this.ids.newId(),
    };
    return this.ships.change(campaignId, (ship) => change(ship, actor));
  }

  /** Muda o cofre e conta quanto dinheiro entrou (ou saiu, negativo) de verdade. */
  async moveMoney(
    campaignId: string,
    change: (ship: Ship, actor: ShipActor) => Ship,
  ): Promise<number> {
    let before = 0;
    const ship = await this.change(campaignId, (current, actor) => {
      before = vaultOf(current);
      return change(current, actor);
    });
    return vaultOf(ship) - before;
  }
}
