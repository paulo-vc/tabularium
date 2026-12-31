/* O clima da cena: o que se vê, ouve e cheira, e um efeito leve para quem quiser usar. */
export interface Clima {
  n: string;
  c: string;
  v: string;
  o: string;
  h: string;
  e: string;
}
const G = (g: string, c: string, t: string): [string, Clima[]] => [
  g,
  t
    .trim()
    .split('\n')
    .map((z) => {
      const [n, v, o, h, e] = z.trim().split('|');
      return { n, c, v, o, h, e };
    }),
];
export const CLIMAS: [string, Clima[]][] = [
  G(
    'Do dia a dia',
    '#8d9aa6',
    `
Chuva forte|A rua vira espelho, e ninguém enxerga a esquina.|Chuva no telhado. Dá para gritar sem ser ouvido.|Terra molhada e asfalto quente.|*Percepção* de longe com um passo a menos. *Furtividade* com um passo a mais.
Neblina|Os postes viram bolas de luz. A três metros, tudo é vulto.|O som parece vir de todo lado.|Água parada.|Não dá para mirar além do *alcance curto*.
Falta de luz|Só o que a lanterna alcança. O resto se mexe, ou parece.|A geladeira parou. O silêncio pesa.|Vela e poeira.|Sem luz, *Percepção* e *Pontaria* têm um passo a menos.
Calor parado|Tudo brilha de suor, e o ar treme no chão.|Ventilador rangendo, sempre no mesmo ponto.|Lixo e ferro quente.|Quem está de casaco ou armadura perde 1 PD por cena.
Lugar cheio|Rosto demais, e ninguém olha de volta.|Conversa, talher, música ao fundo.|Fritura e perfume.|*Furtividade* com um passo a mais. Qualquer tiro vira *pânico*.
Frio de rachar|A respiração sai branca, e os dedos ficam duros.|O chão estala.|Nada. O frio apaga o cheiro.|*Crime*, *Medicina* e *Pontaria* sem luva têm um passo a menos.`,
  ),
  G(
    'Ordem',
    '#a9834f',
    `
Sangue|A parede parece suada, e o vermelho fica vermelho demais.|Um coração batendo, fora do ritmo do seu.|Ferro.|Quem está *ferido* sente fome ou raiva.
Morte|A tinta descasca enquanto você olha. As plantas secaram.|Relógio parado, e mesmo assim o tique.|Terra de cemitério.|Descanso rápido aqui recupera *1 a menos*.
Conhecimento|Letras aparecem onde não tinha nada, e somem quando você lê.|Alguém sussurra a sua próxima frase.|Papel velho e cera.|Quem *lê em voz alta* perde 1 PD, e descobre uma coisa verdadeira.
Energia|As lâmpadas piscam no ritmo da sua fala.|Zumbido no fundo do ouvido.|Ozônio e plástico queimado.|Aparelho eletrônico falha se o dado de *Tecnologia* cair em 1.
Medo|O corredor ficou mais comprido desde que você entrou.|Seus passos, mais um.|O quarto da sua infância.|Quem está *sozinho* testa *Disciplina* com um passo a menos.`,
  ),
  G(
    'Umbral',
    '#1fb8a6',
    `
Hemogeia|Veias finas correm no reboco, e pulsam.|Líquido andando dentro da parede.|Sangue morno.|Ferida aberta *não fecha sozinha* neste lugar.
Talasso|Água onde não tem cano. O reflexo se atrasa.|Maré, a cem quilômetros do mar.|Sal e peixe velho.|Quem fica molhado ouve a água *chamar*. *Disciplina* (DT 7).
Catáclise|As coisas estão inteiras, mas você enxerga onde vão quebrar.|Estalo de vidro, sem vidro.|Fósforo riscado.|Falha com dois dados iguais *quebra* o que estiver na mão.
Vetor|Tudo aponta para o mesmo lado: poeira, cabelo, talher.|Um motor longe, que nunca chega.|Metal quente.|Quem anda *a favor* da linha vai mais longe. Contra, fica lento.
Parallax|A mesma pessoa passou duas vezes pela porta.|Eco antes do som.|Chuvisco de televisão, se tivesse cheiro.|O que a *câmera* mostra não é o que vocês veem.
Entropia|A cor foi embora das coisas, menos de vocês.|O som acaba antes da hora.|Pó.|Munição, pilha e comida *acabam mais cedo*.
Abscôndito|Falta uma porta. Todo mundo lembra dela.|Uma pausa no meio de cada conversa.|Incenso e mofo.|Quem sai do lugar *esquece um detalhe*. O mestre escolhe qual.`,
  ),
];
