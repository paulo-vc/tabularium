import { useLiveQuery } from 'dexie-react-hooks';
import { useLayoutEffect } from 'react';
import { Redirect, Route, Switch, useRoute } from 'wouter';
import { useServices } from '@/app/services-context';
import { Rodape } from '@/components/AppShell';
import { useUnreadChat } from '@/components/live/ChatDock';
import { SessionOverlays } from '@/components/live/SessionOverlays';
import { FriendsPage } from '@/pages/FriendsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SheetPrintPage } from '@/pages/SheetPrintPage';
import { lastSheet } from './last-sheet';
import { PhoneCampaign } from './PhoneCampaign';
import { PhoneHome } from './PhoneHome';
import { PhoneInvite } from './PhoneInvite';
import { PhoneNewSheet } from './PhoneNewSheet';
import { PhonePage } from './PhonePage';
import { PhoneSheet, SheetCodex } from './PhoneSheet';
import { UnreadChat } from './unread-chat';
import './phone.css';

/**
 * O app do celular (ADR 0013): só para jogar. Tudo parte da ficha, e a mesa é o outro lado dela.
 * Preparar e conduzir a campanha fica no computador.
 */
export function PhoneApp() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.app = 'celular';
    return () => {
      delete root.dataset.app;
    };
  }, []);
  const [readingChat] = useRoute('/fichas/:id/mesa/chat');
  const unread = useUnreadChat(readingChat);
  return (
    <div className="bg-background text-foreground flex min-h-dvh flex-col print:block print:bg-white">
      <UnreadChat value={unread}>
        <Switch>
          <Route path="/" component={Start} />
          <Route path="/fichas" component={PhoneHome} />
          <Route path="/nova" component={PhoneNewSheet} />
          <Route path="/convite/:code?">
            {({ code }) => <PhoneInvite key={code ?? ''} code={code} />}
          </Route>
          <Route path="/campanhas/:id/trocar">
            {({ id }) => <PhoneCampaign key={id} id={id} choosing />}
          </Route>
          <Route path="/campanhas/:id/*?">{({ id }) => <PhoneCampaign key={id} id={id} />}</Route>
          <Route path="/amigos">
            <PhonePage title="Amigos">
              <FriendsPage />
            </PhonePage>
          </Route>
          <Route path="/configuracoes">
            <PhonePage title="Configurações">
              <SettingsPage />
              <div className="-mx-4 pt-6">
                <Rodape />
              </div>
            </PhonePage>
          </Route>
          <Route path="/fichas/:id/imprimir">
            {({ id }) => (
              <main className="w-full flex-1 p-4 print:p-0">
                <SheetPrintPage key={id} id={id} />
              </main>
            )}
          </Route>
          <Route path="/fichas/:id/codice">{({ id }) => <SheetCodex key={id} id={id} />}</Route>
          {/* A ficha continua montada do lado da mesa: voltar a ela não perde a aba nem o lugar. */}
          <Route<{ id: string; side?: string; part?: string }> path="/fichas/:id/:side?/:part?">
            {({ id, side, part }) => (
              <PhoneSheet key={id} id={id} part={side === 'mesa' ? (part ?? 'agora') : undefined} />
            )}
          </Route>
          {/* Endereços das telas que só o computador tem. */}
          <Route>
            <Redirect to="/fichas" replace />
          </Route>
        </Switch>
      </UnreadChat>
      <div className="print:hidden">
        <SessionOverlays />
      </div>
    </div>
  );
}

/** O app abre na última ficha usada. Sem ela, na lista. */
function Start() {
  const { sheetRepository } = useServices();
  const last = useLiveQuery(async () => {
    const id = lastSheet();
    return id && (await sheetRepository.get(id)) ? id : null;
  }, [sheetRepository]);
  if (last === undefined) return null;
  return <Redirect to={last ? `/fichas/${last}` : '/fichas'} replace />;
}
