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

export async function leRetrato(arquivo: Blob) {
  const endereco = URL.createObjectURL(arquivo);
  try {
    const imagem = await new Promise<HTMLImageElement>((pronto, falhou) => {
      const imagem = new Image();
      imagem.onload = () => pronto(imagem);
      imagem.onerror = () => falhou(new Error('Não consegui abrir essa imagem.'));
      imagem.src = endereco;
    });
    const lado = 440;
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
    const escala = Math.min(1, 1280 / Math.max(imagem.width, imagem.height));
    const tela = document.createElement('canvas');
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    tela.getContext('2d')?.drawImage(imagem, 0, 0, tela.width, tela.height);
    return tela.toDataURL('image/jpeg', 0.72);
  } finally {
    URL.revokeObjectURL(endereco);
  }
}
