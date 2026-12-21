# Relay WebSocket do Tabularium RPG

Servidor mínimo (zero dependências) que repassa bytes já cifrados ponta a ponta (`AES-256-GCM`) entre o Mestre e os jogadores quando a conexão direta WebRTC falha (4G/5G CGNAT, NAT simétrico ou firewall).

- **Cego (zero-knowledge):** recebe apenas o hash opaco da sala e bytes cifrados. Sem o segredo do convite, o servidor não lê nem altera nada e não grava nada em disco.
- **Baixa latência no Brasil:** roda na rede global da [Cloudflare Workers](https://dash.cloudflare.com) (São Paulo, Rio, Fortaleza, etc.) na porta `443` (`wss://`).
- **Gratuito e sem cartão:** usa Durable Objects com WebSocket Hibernation no **Workers Free Plan** (100.000 requisições/dia, 13.000 GB-s/dia, sem cold start e sem gastar cota enquanto a mesa está parada).

## Como publicar na Cloudflare Workers (2 minutos)

### Opção 1 — Pelo navegador (conectando o GitHub)

1. Crie ou acesse sua conta gratuita em [dash.cloudflare.com](https://dash.cloudflare.com).
2. No menu lateral, clique em **Compute (Workers)** → **Workers & Pages** → **Create** → **Import a repository** (GitHub).
3. Selecione o repositório `paulo-vc/tabularium` e configure:
   - **Root directory (path):** `services/relay`
   - **Build command:** deixe vazio
   - **Deploy command:** `npx wrangler deploy`
4. Clique em **Save and Deploy**. A Cloudflare gera a URL `https://tabularium-relay.<seu-subdominio>.workers.dev`.

### Opção 2 — Pelo terminal (1 comando)

```bash
cd services/relay
npx wrangler login
npx wrangler deploy
```

## Como testar e ligar no Tabularium

1. Abra `https://tabularium-relay.<seu-subdominio>.workers.dev/` no navegador — deve responder `Tabularium Relay OK`.
2. Use `wss://tabularium-relay.<seu-subdominio>.workers.dev` em **Configurações › Conexão › Servidor relay próprio** no app (ou defina `DEFAULT_RELAY_URL` em `packages/sync/src/webrtc-transport.ts` para já vir pronto para todos os usuários).
