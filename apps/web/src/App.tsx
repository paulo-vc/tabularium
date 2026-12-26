import { useState } from 'react';
import { Route, Router, Switch } from 'wouter';
import { useHashLocation } from 'wouter/use-hash-location';
import type { Services } from '@/app/services';
import { ServicesProvider } from '@/app/services-context';
import { AppShell } from '@/components/AppShell';
import { Toaster } from '@/components/ui/sonner';
import { isPhoneApp } from '@/lib/open-external';
import { animateNavigation } from '@/lib/page-transition';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { CampaignPlace } from '@/lib/campaign-path';
import { AgendaPage } from '@/pages/AgendaPage';
import { CampaignPage } from '@/pages/CampaignPage';
import { CampaignsPage } from '@/pages/CampaignsPage';
import { CommunityPage } from '@/pages/CommunityPage';
import { EditorPage } from '@/pages/EditorPage';
import { FriendsPage } from '@/pages/FriendsPage';
import { HomePage } from '@/pages/HomePage';
import { SheetsPage } from '@/pages/SheetsPage';
import { InvitePage } from '@/pages/InvitePage';
import { PlayerSheetPage } from '@/pages/PlayerSheetPage';
import { SheetPage } from '@/pages/SheetPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SheetPrintPage } from '@/pages/SheetPrintPage';
import { CampaignCodexPage, SystemPage } from '@/pages/SystemPage';
import { SystemsPage } from '@/pages/SystemsPage';
import { PhoneApp } from '@/phone/PhoneApp';

/**
 * Rotas com hash (`#/fichas/…`): funcionam sem configuração de servidor, tanto no
 * GitHub Pages quanto dentro do app desktop.
 */
export function App({ services }: { services: Services }) {
  const [phone] = useState(isPhoneApp);
  return (
    <ServicesProvider services={services}>
      <TooltipProvider>
        <Router hook={useHashLocation} aroundNav={animateNavigation}>
          {phone ? (
            <PhoneApp />
          ) : (
            <AppShell>
              <Switch>
                <Route path="/" component={HomePage} />
                <Route path="/fichas" component={SheetsPage} />
                <Route path="/sistemas" component={SystemsPage} />
                <Route path="/sistemas/comunidade" component={CommunityPage} />
                <Route path="/sistemas/editor/:id">
                  {(params) => <EditorPage key={params.id} id={params.id} />}
                </Route>
                <Route path="/sistemas/:id">
                  {(params) => <SystemPage key={params.id} id={params.id} />}
                </Route>
                <Route path="/campanhas" component={CampaignsPage} />
                <Route path="/campanhas/agenda" component={AgendaPage} />
                <Route path="/amigos" component={FriendsPage} />
                <Route path="/configuracoes" component={SettingsPage} />
                <Route path="/campanhas/:id/jogadores/:sheetId">
                  {(params) => (
                    <PlayerSheetPage
                      key={params.sheetId}
                      campaignId={params.id}
                      sheetId={params.sheetId}
                    />
                  )}
                </Route>
                <Route path="/campanhas/:id/codice">
                  {(params) => <CampaignCodexPage key={params.id} campaignId={params.id} />}
                </Route>
                <Route<
                  CampaignPlace & { id: string }
                > path="/campanhas/:id/:section?/:part?/:item?">
                  {({ id, ...place }) => <CampaignPage key={id} id={id} place={place} />}
                </Route>
                <Route path="/convite/:code">
                  {(params) => <InvitePage key={params.code} code={params.code} />}
                </Route>
                <Route path="/fichas/:id/imprimir">
                  {(params) => <SheetPrintPage key={params.id} id={params.id} />}
                </Route>
                <Route path="/fichas/:id">
                  {(params) => <SheetPage key={params.id} id={params.id} />}
                </Route>
                <Route>
                  <p className="text-muted-foreground py-16 text-center">Página não encontrada.</p>
                </Route>
              </Switch>
            </AppShell>
          )}
        </Router>
        <Toaster
          richColors
          position="bottom-center"
          // No celular, acima da barra de baixo e do que se escreve no chat.
          mobileOffset={{
            bottom: 'calc(var(--barra-polegar, 0px) + var(--escrita, 0px) + 0.75rem)',
          }}
        />
      </TooltipProvider>
    </ServicesProvider>
  );
}
