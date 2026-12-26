import { linkedSheetId, roleOf, type Campaign } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { LogOutIcon } from 'lucide-react';
import { useState } from 'react';
import { Redirect } from 'wouter';
import { useServices } from '@/app/services-context';
import { useCreateBackup } from '@/components/BackupSection';
import { CampaignCover } from '@/components/campaign/CampaignCover';
import { DangerZone } from '@/components/campaign/DangerZone';
import { Button } from '@/components/ui/button';
import { useDeviceId } from '@/components/use-device';
import { EnterTable } from './EnterTable';
import { PhonePage } from './PhonePage';

/**
 * A campanha fora da ficha: quem é Mestre vê que ela abre no computador; quem joga vai para a
 * mesa da ficha, ou escolhe o personagem se ainda não tem (`choosing`: se quer trocar).
 */
export function PhoneCampaign({ id, choosing = false }: { id: string; choosing?: boolean }) {
  const { campaignRepository, sheetRepository } = useServices();
  const deviceId = useDeviceId();
  const data = useLiveQuery(async () => {
    if (!deviceId) return undefined;
    const campaign = await campaignRepository.get(id);
    const sheetId = campaign && linkedSheetId(campaign, deviceId);
    return { campaign, sheet: sheetId ? await sheetRepository.get(sheetId) : undefined };
  }, [campaignRepository, sheetRepository, id, deviceId]);
  // Ao entrar, a ficha é vinculada antes de a tela trocar: quem leva a ela é `EnterTable`.
  const [entering, setEntering] = useState(choosing);
  if (!data || !deviceId) return null;
  const { campaign, sheet } = data;
  if (!campaign) return <Redirect to="/fichas" replace />;
  if (roleOf(campaign, deviceId) === 'mestre') return <OnComputer campaign={campaign} />;
  if (sheet && !entering) return <Redirect to={`/fichas/${sheet.id}/mesa`} replace />;
  if (!sheet && !entering) setEntering(true);
  return (
    <PhonePage title={choosing ? 'Trocar de personagem' : 'Entrar na mesa'}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl leading-tight uppercase wrap-anywhere">{campaign.name}</h1>
          <p className="text-muted-foreground">
            Mestre: {campaign.gmName}. Sistema: {campaign.templateName}
          </p>
        </div>
        <EnterTable campaign={campaign} />
        {!choosing && (
          <DangerZone
            campaign={campaign}
            title="Sair da campanha"
            description="A campanha sai deste aparelho."
            action="Sair"
            icon={<LogOutIcon />}
          />
        )}
      </div>
    </PhonePage>
  );
}

function OnComputer({ campaign }: { campaign: Campaign }) {
  const { creating, create } = useCreateBackup();
  return (
    <PhonePage
      title={campaign.name}
      cover={<CampaignCover campaign={campaign} className="h-60 rounded-none" />}
    >
      <h1 className="text-3xl leading-tight uppercase">Esta mesa abre no computador</h1>
      <p className="text-muted-foreground mt-2">
        O celular agora é só para jogar. A campanha continua guardada aqui até você levá-la.
      </p>
      <Button
        className="mt-5 h-12 w-full text-base"
        disabled={creating}
        // Com as imagens e as músicas: é a campanha inteira que vai para o computador.
        onClick={() => void create(true)}
      >
        Salvar cópia para levar
      </Button>
    </PhonePage>
  );
}
