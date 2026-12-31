# Sistemas para o repositório da comunidade

Arquivos prontos para publicar no repositório `tabula-templates`. Eles **não** vêm embutidos
no app, porque a licença do sistema não cobre claramente apps de ficha. No repositório da
comunidade, cada pessoa decide instalar.

| Arquivo                   | Sistema                               | Licença                                       |
| ------------------------- | ------------------------------------- | --------------------------------------------- |
| `dualidade.json`          | Compatível com Daggerheart™ (SRD 1.0) | Darrington Press Community Gaming License     |
| `pathfinder-2e.json`      | Pathfinder 2e (fã), antes Lendas d20  | Política de uso da Paizo e ORC                |
| `masmorras-5e.json`       | D&D 5e, regras de 2014 (SRD 5.1)      | CC BY 4.0                                     |
| `sacramento.json`         | Sacramento RPG (fã)                   | Conteúdo de fãs, não oficial                  |
| `chamado-de-cthulhu.json` | Chamado de Cthulhu (fã)               | Política de Material de Fãs da Chaosium       |
| `delta-verde.json`        | Delta Verde (fã)                      | Conteúdo de fãs, só para uso particular       |
| `segunda-ordem.json`      | Segunda Ordem (fã)                    | Licença da Comunidade de Ordem Paranormal 1.0 |

Regras da DPCGL seguidas: o nome "Daggerheart" não aparece no título, só como
"compatível com" na descrição, que traz a atribuição exigida. Antes de publicar, confira a
versão atual da licença em https://darringtonpress.com/license.

O Pathfinder 2e mantém o `id` `lendas-d20-orc` do sistema que vinha no app, para as fichas antigas
receberem a versão nova como atualização. Ele segue a política de uso da Paizo (Community Use
Policy, paizo.com/licenses/communityuse): gratuito, não oficial e com o aviso exigido na descrição.
O bestiário (149 criaturas) e as listas da ficha própria trazem números e resumos em português do
conteúdo ORC do Player Core, Player Core 2, GM Core e Monster Core, sem o texto dos livros.

O `masmorras-5e.json` é um sistema à parte do D&D que vem no app: tem outra folha, com guia, e outros
campos. Tudo o que ele e a folha trazem (classes, magias, itens, 196 criaturas) sai do SRD 5.1, traduzido
e resumido, com a atribuição exigida na descrição. O que é só dos livros pagos ficou de fora; quem tem o
livro pode escrever o seu em **Códice › Criar o seu**. Os números calculados pela folha ficam em campos
comuns, e o resto do personagem em campos de texto da seção "Guardado pela folha".

O `sacramento.json` é uma ficha de fãs, sem ligação com a editora: os textos são resumos com palavras
próprias e o jogo pede o livro. Não achamos uma licença de conteúdo de fãs publicada: confirme com a
editora antes de divulgar. Os 15 NPCs, o gerador deles, a conta do perigo e os
limites de estoque do bando são da casa. A ordem das
cartas na iniciativa (do 2 ao Ás, e no empate Espadas, Copas, Ouros e Paus) é uma interpretação. As
imagens da folha foram feitas com IA por quem criou a ficha; nenhuma veio do livro.

O `segunda-ordem.json` é uma ficha de fãs, grátis, para o playtest da segunda edição de Ordem Paranormal.
Segue a [Licença da Comunidade](https://ordemparanormal.com.br/licenca) (versão 1.0): aviso de conteúdo não
oficial no começo da descrição, aviso de material feito com IA, a marca fora do nome e nenhum texto dos
livros. Não traz imagem nenhuma. É outro sistema, separado do `ordem-paranormal-2-mysterium`. O
`segunda-ordem-personagens.json` não é um sistema: são os 18 personagens dos playtests, com os textos
reescritos, no formato da ficha avulsa. Com o sistema instalado, entram em **Fichas › Importar**.

O `chamado-de-cthulhu.json` é uma ficha de fãs, grátis, para a 7ª edição. Segue a [Política de Material de
Fãs da Chaosium](https://www.chaosium.com/fan-use-and-licensing-q-a/): aviso na descrição, nenhuma cobrança
e nenhum trecho dos livros, só resumos com palavras próprias. Os ícones são de game-icons.net (CC BY 3.0); os
desenhos das barras e das características foram feitos com IA por quem criou a ficha. É outro sistema, com
outro `id`, separado do `chamado-cthulhu-7e-fan`, que usa a ficha comum do app.

O `delta-verde.json` é uma ficha de fãs para a mesa de quem a fez. **Não vai para o catálogo:** a política da editora para material de fã não permite publicar aplicativos nem material feito
com IA. Por isso o nome é outro, e não há logo, arte nem trecho dos livros. Os desenhos das barras e dos
atributos foram feitos com IA por quem criou a ficha; os ícones são de game-icons.net (CC BY 3.0).

Os testes em `src/community.test.ts` passam cada arquivo pelas mesmas regras da publicação
(`prepareSubmission`).
