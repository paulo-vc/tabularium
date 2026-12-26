import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { NostrPostOffice } from '@tabula/sync';
import { createWebRtcTransport } from '@tabula/sync/webrtc';
import { createServices } from './app/services';
import { keepSessionAcrossReloads } from './lib/session-resume';
import { activeRelayUrl } from './lib/relay-setting';
import { applyMotion } from './lib/motion';
import { isPhoneApp } from './lib/open-external';
import { startTheme } from './lib/theme';
import { createRelayTransport } from './testing/relay-transport';
import './index.css';

// Tema claro/escuro: o escolhido em Configurações, ou o do sistema operacional.
startTheme();
applyMotion();

// Só os testes de ponta a ponta definem `VITE_E2E_RELAY` (relay local em vez de WebRTC). No
// build normal a condição é constante e o transporte de teste nem entra no pacote.
const e2eRelay = import.meta.env.VITE_E2E_RELAY as string | undefined;
const services = createServices(undefined, {
  createTransport: e2eRelay
    ? createRelayTransport(e2eRelay)
    : (room) => createWebRtcTransport({ ...room, relayUrl: activeRelayUrl() }),
  createPostOffice: () => new NostrPostOffice(e2eRelay ? [`${e2eRelay}/amigos`] : undefined),
});
if (isPhoneApp()) keepSessionAcrossReloads(services.session, localStorage, 3 * 60 * 60_000);
else keepSessionAcrossReloads(services.session);
// Campanhas antigas do Mestre ganham a chave (todo convite leva a chave do Mestre).
void services.campaigns
  .ensureGmKeys()
  .catch((error: unknown) => console.error('Falha ao criar a chave do Mestre', error));
// Fichas e campanhas de um sistema que saiu do app (o Lendas d20) o ganham como instalado.
void Promise.all([services.sheetRepository.list(), services.campaignRepository.list()])
  .then(([sheets, campaigns]) =>
    services.catalog.adoptRetired([...sheets, ...campaigns].map((item) => item.templateRef.id)),
  )
  .catch((error: unknown) => console.error('Falha ao instalar sistemas aposentados', error));
// Guarda o estado da sessão ao vivo se a aba for fechada ou escondida.
window.addEventListener('pagehide', () => {
  void services.session.flush();
  services.friends.leave();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void services.session.flush();
  else services.friends.wake();
});
// Só quem já usa os amigos se liga aos relays deles.
void services.friends
  .start()
  .catch((error: unknown) => console.error('Falha ao ligar os amigos', error));

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root não encontrado');

createRoot(root).render(
  <StrictMode>
    <App services={services} />
  </StrictMode>,
);
