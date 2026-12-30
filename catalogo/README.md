# Catálogo de sistemas

As fichas que o Tabularium RPG oferece em **Sistemas → Explorar comunidade**. São feitas por fãs e não são oficiais. Um sistema é **dado, não código**: um arquivo JSON com campos, fórmulas e layout, que não executa nada no aparelho.

```
templates/<id>/<versão>.json   arquivo publicado (não muda mais)
templates/<id>/registro.json   conta dona do sistema e data de cada versão
index.json                     lista lida pelo app (gerada, não editar à mão)
```

O app baixa a lista e os arquivos pela CDN jsDelivr e confere o SHA-256 de cada um antes de instalar. **O que entra na `main` chega na hora a quem usa o app:** se o sistema depende de algo que ainda não saiu, ponha a versão em `minAppVersion`.

## Publicar pelo app

1. Em **Sistemas**, clique em **Publicar** no sistema que você criou. O app baixa o arquivo e abre o formulário.
2. Arraste o arquivo para o campo **Arquivo do sistema**, escolha a licença e envie. É preciso uma conta gratuita no GitHub.
3. Uma verificação responde na issue em poucos minutos. Se houver problemas, corrija e edite a issue.
4. Estando certo, um PR é aberto sozinho. Depois da revisão, o sistema aparece no app.

## Publicar pelo repositório

```bash
pnpm catalogo add <arquivo.json> <usuário do GitHub>   # inclui o sistema e atualiza a lista
pnpm catalogo check                                    # confere tudo
pnpm catalogo index                                    # refaz a lista, depois de um conflito
```

## Regras

- **Licença obrigatória**, que diz como outras pessoas podem usar o sistema.
- **Sem conteúdo protegido:** mecânicas podem ser descritas; textos copiados de livros são recusados, salvo sob licença aberta, como a CC BY do SRD.
- **Versões publicadas não mudam:** uma correção vira versão nova, e quem instalou é avisado no app.
- O `id` pertence a quem o publicou primeiro, e só essa conta publica as versões seguintes.
- PR aberto pela automação: feche e reabra para o CI rodar.
