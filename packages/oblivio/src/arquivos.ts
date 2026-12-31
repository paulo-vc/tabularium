/** O recado de um erro, para mostrar. */
export const porque = (erro: unknown) => (erro instanceof Error ? erro.message : 'Não deu certo.');

/** Baixa um arquivo. */
export function salvaArquivo(nome: string, texto: string) {
  const arquivo = new Blob([texto], { type: 'application/json' });
  const endereco = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = endereco;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 2000);
}

export const escolheArquivo = (tipos: string) =>
  new Promise<File | null>((pronto) => {
    const campo = document.createElement('input');
    campo.type = 'file';
    campo.accept = /json/.test(tipos) && matchMedia('(pointer:coarse)').matches ? '' : tipos;
    campo.onchange = () => pronto(campo.files?.[0] ?? null);
    campo.oncancel = () => pronto(null);
    campo.click();
  });

/** O maior texto de uma imagem de corpo inteiro: a ficha e o palco levam várias. */
const CORPO_MAX = 90_000;

/**
 * A imagem de corpo inteiro, sem a sobra transparente em volta. A que não tem transparência sai em
 * JPEG: é assim que o palco sabe pôr moldura nela.
 */
export async function leCorpo(arquivo: Blob) {
  const endereco = URL.createObjectURL(arquivo);
  try {
    const imagem = await new Promise<HTMLImageElement>((pronto, falhou) => {
      const imagem = new Image();
      imagem.onload = () => pronto(imagem);
      imagem.onerror = () => falhou(new Error('Não consegui abrir essa imagem.'));
      imagem.src = endereco;
    });
    const tela = document.createElement('canvas');
    const pinta = (lado: number, [x, y, w, h]: readonly number[]) => {
      const escala = Math.min(1, lado / Math.max(w, h));
      tela.width = Math.max(1, Math.round(w * escala));
      tela.height = Math.max(1, Math.round(h * escala));
      const lapis = tela.getContext('2d', { willReadFrequently: true });
      lapis?.drawImage(imagem, x, y, w, h, 0, 0, tela.width, tela.height);
      return lapis;
    };
    const tudo = [0, 0, imagem.width, imagem.height];
    const pontos = pinta(300, tudo)?.getImageData(0, 0, tela.width, tela.height).data;
    const { width, height } = tela;
    let [x0, y0, x1, y1] = [width, height, -1, -1];
    let vazado = false;
    for (let i = 3; pontos && i < pontos.length; i += 4) {
      if (pontos[i] < 24) {
        vazado = true;
        continue;
      }
      const x = ((i - 3) / 4) % width;
      const y = Math.floor((i - 3) / 4 / width);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    if (x1 < 0) throw new Error('Essa imagem está vazia.');
    const vezes = imagem.width / width;
    const corte = vazado
      ? [x0 * vezes, y0 * vezes, (x1 - x0 + 1) * vezes, (y1 - y0 + 1) * vezes]
      : tudo;
    for (let lado = 560; ; lado = Math.round(lado * 0.8)) {
      pinta(lado, corte);
      const saida = tela.toDataURL(vazado ? 'image/webp' : 'image/jpeg', 0.82);
      if (saida.length <= CORPO_MAX || lado < 120) return saida;
    }
  } finally {
    URL.revokeObjectURL(endereco);
  }
}

/**
 * Um token redondo, com a borda na cor de quem é. A folga dos lados faz ele caber num lugar do
 * palco.
 */
export async function leToken(foto: Blob | string, cor: string) {
  const endereco = typeof foto === 'string' ? foto : URL.createObjectURL(foto);
  try {
    const imagem = await new Promise<HTMLImageElement>((pronto, falhou) => {
      const imagem = new Image();
      imagem.onload = () => pronto(imagem);
      imagem.onerror = () => falhou(new Error('Não consegui abrir essa imagem.'));
      imagem.src = endereco;
    });
    const lado = 240;
    const tela = document.createElement('canvas');
    tela.width = lado * 1.5;
    tela.height = lado;
    const lapis = tela.getContext('2d');
    if (!lapis) throw new Error('Não consegui abrir essa imagem.');
    const circulo = (raio: number) => {
      lapis.beginPath();
      lapis.arc(tela.width / 2, lado / 2, raio, 0, Math.PI * 2);
    };
    const corte = Math.min(imagem.width, imagem.height);
    lapis.save();
    circulo(lado / 2 - 6);
    lapis.clip();
    lapis.fillStyle = '#17131a';
    lapis.fillRect(0, 0, tela.width, lado);
    lapis.drawImage(
      imagem,
      (imagem.width - corte) / 2,
      Math.max(0, (imagem.height - corte) * 0.1),
      corte,
      corte,
      tela.width / 2 - lado / 2,
      0,
      lado,
      lado,
    );
    lapis.restore();
    for (const [tinta, traco] of [
      ['#000', 12],
      [cor, 6],
    ] as const) {
      circulo(lado / 2 - 7);
      lapis.strokeStyle = tinta;
      lapis.lineWidth = traco;
      lapis.stroke();
    }
    return tela.toDataURL('image/webp', 0.85);
  } finally {
    if (typeof foto !== 'string') URL.revokeObjectURL(endereco);
  }
}

/** Um quadrado da foto, com o lado pedido. */
export async function leRetrato(arquivo: Blob, lado = 440) {
  const endereco = URL.createObjectURL(arquivo);
  try {
    const imagem = await new Promise<HTMLImageElement>((pronto, falhou) => {
      const imagem = new Image();
      imagem.onload = () => pronto(imagem);
      imagem.onerror = () => falhou(new Error('Não consegui abrir essa imagem.'));
      imagem.src = endereco;
    });
    const corte = Math.min(imagem.width, imagem.height);
    const tela = document.createElement('canvas');
    tela.width = tela.height = lado;
    tela
      .getContext('2d')
      ?.drawImage(
        imagem,
        (imagem.width - corte) / 2,
        Math.max(0, (imagem.height - corte) * 0.2),
        corte,
        corte,
        0,
        0,
        lado,
        lado,
      );
    return tela.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(endereco);
  }
}

export const nomeDeArquivo = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'personagem';

export async function leFundo(arquivo: Blob) {
  const endereco = URL.createObjectURL(arquivo);
  try {
    const imagem = await new Promise<HTMLImageElement>((pronto, falhou) => {
      const imagem = new Image();
      imagem.onload = () => pronto(imagem);
      imagem.onerror = () => falhou(new Error('Não consegui abrir essa imagem.'));
      imagem.src = endereco;
    });
    const escala = Math.min(1, 960 / Math.max(imagem.width, imagem.height));
    const tela = document.createElement('canvas');
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    tela.getContext('2d')?.drawImage(imagem, 0, 0, tela.width, tela.height);
    return tela.toDataURL('image/jpeg', 0.6);
  } finally {
    URL.revokeObjectURL(endereco);
  }
}
