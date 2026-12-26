/** Por que o sistema da campanha não chegou do Mestre. */
export const RECEIPT_FAILURE: Record<
  'mestre-ausente' | 'falha-de-conexao' | 'campanha-ausente',
  string
> = {
  'mestre-ausente':
    'O Mestre não respondeu. Peça ao Mestre para abrir a sessão da campanha e tente de novo.',
  'falha-de-conexao':
    'A conexão com o Mestre não abriu, nem pelo servidor de apoio. Tentem outra rede ou importe o arquivo do sistema.',
  'campanha-ausente': 'Campanha não encontrada.',
};
