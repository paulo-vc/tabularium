# 0013 — O app do Android é só para jogar

- **Status:** Aceita
- **Data:** 2026-12-26
- **Substitui em parte:** [0010](0010-distribuicao-desktop-e-android.md) (o Android com tudo o que o computador tem)

## Contexto

O app do Android era o mesmo do computador, espremido numa coluna. A História, o mural, o bestiário e a criação de sistemas não cabem numa tela de celular, e cada recurso novo precisava ser desenhado e testado duas vezes. Quem usa o celular passa quase todo o tempo na própria ficha.

## Decisão

- **O celular é do jogador.** Tudo parte da ficha: o app abre na última usada, e uma ficha de campanha tem dois lados, **Ficha** e **Mesa** (o combate e as rolagens, o que o Mestre mostrou, o chat).
- **Mestrar fica no computador:** criar campanha, História, Acervo, bestiário, NPCs, editar o mural, criar sistemas, calendário do mundo, Discord e OBS.
- **Vale para o app do Android**, no celular e no tablet. A janela estreita no computador continua com o app inteiro.
- **O mesmo código.** `PhoneApp` troca as rotas e a moldura; a ficha, a sessão, os dados e o banco são os mesmos. Não há outro protocolo nem outro formato.
- **Ninguém perde campanha.** A que já era mestrada no celular fica guardada e oferece uma cópia completa para restaurar no computador.

## Consequências

- Recurso novo do Mestre não precisa mais de tela de celular. Recurso novo do jogador precisa das duas.
- Quem só tem celular não consegue mestrar.
- O WebView do Android não salva arquivos nem imprime sozinho, e a cópia da campanha depende disso. `apps/desktop/android/MainActivity.kt` faz essa ponte, e o workflow o põe no projeto gerado a cada build.
