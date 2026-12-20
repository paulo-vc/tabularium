# Relay WebSocket do Tabularium RPG

Servidor mínimo (zero dependências) que repassa bytes já cifrados ponta a ponta (`AES-256-GCM`) entre o Mestre e os jogadores quando a conexão direta WebRTC falha (4G/5G CGNAT, NAT simétrico ou firewall).

- **Cego (zero-knowledge):** recebe apenas o hash opaco da sala e bytes cifrados. Sem o segredo do convite, o servidor não lê nem altera nada.
- **Multi-região:** usa `BroadcastChannel` nativo do Deno Deploy para ligar participantes conectados em datacenters diferentes.
- **Gratuito e sem cartão:** roda no plano gratuito do [Deno Deploy](https://dash.deno.com) (1 milhão de requisições/mês, porta 443 `wss://`).

## Como publicar no Deno Deploy (2 minutos)

1. Acesse [dash.deno.com](https://dash.deno.com) e entre com sua conta do GitHub.
2. Clique em **New Project** → escolha o repositório `paulo-vc/tabularium`.
3. Configure:
   - **Entrypoint:** `services/relay/main.ts`
   - **Build step:** deixe vazio (não precisa de build).
4. Clique em **Deploy Project**. O Deno Deploy gera uma URL `https://<seu-projeto>.deno.dev`.
5. Teste abrindo `https://<seu-projeto>.deno.dev/` — deve responder `Tabularium Relay OK`.
6. Use `wss://<seu-projeto>.deno.dev` em **Configurações › Conexão › Servidor relay** no app (ou defina `DEFAULT_RELAY_URL` em `packages/sync/src/webrtc-transport.ts` para já vir pronto para todos os usuários).
