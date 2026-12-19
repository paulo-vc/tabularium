import type { DocumentContent, DocumentMetaKey, DocumentTemplate } from '@tabula/domain';

/** Um detalhe do modelo. O que não está aqui o papel não mostra, mesmo que esteja guardado. */
export interface TemplateField {
  key: DocumentMetaKey;
  label: string;
  example: string;
}

interface TemplateInfo {
  label: string;
  /** Como se chama o título neste modelo. */
  title: string;
  /** Título provisório de um documento novo. */
  fresh: string;
  fields: readonly TemplateField[];
  /** O que aparece na miniatura, ao escolher o modelo. */
  sample: Omit<DocumentContent, 'template'>;
}

export const TEMPLATE_INFO: Record<DocumentTemplate, TemplateInfo> = {
  pergaminho: {
    label: 'Pergaminho',
    title: 'Título',
    fresh: 'Novo pergaminho',
    fields: [{ key: 'from', label: 'Assinatura', example: 'Rei Aldemar II' }],
    sample: {
      title: 'Por ordem do rei',
      body: 'Saibam todos que a estrada do norte está fechada até a próxima lua.',
      meta: { from: 'Rei Aldemar II' },
    },
  },
  carta: {
    label: 'Carta',
    title: 'Título',
    fresh: 'Nova carta',
    fields: [
      { key: 'date', label: 'Data', example: '14 de outubro' },
      { key: 'from', label: 'Assinatura', example: 'Com carinho, M.' },
    ],
    sample: {
      title: 'Querida Rita,',
      body: 'Não venha me procurar. Queime esta carta depois de ler.',
      meta: { date: '14 de outubro', from: 'M.' },
    },
  },
  jornal: {
    label: 'Jornal',
    title: 'Manchete',
    fresh: 'Nova manchete',
    fields: [
      { key: 'publication', label: 'Nome do jornal', example: 'Gazeta do Vale' },
      { key: 'date', label: 'Data e edição', example: 'Terça-feira · Edição 412' },
    ],
    sample: {
      title: 'Luzes estranhas na mata',
      body: 'Moradores relatam luzes na trilha velha. O lenhador Joaquim não volta para casa há três noites.',
      meta: { publication: 'Gazeta do Vale', date: 'Terça-feira · Edição 412' },
    },
  },
  policial: {
    label: 'Ficha policial',
    title: 'Título',
    fresh: 'Nova ficha policial',
    fields: [
      { key: 'caseNumber', label: 'Caso', example: 'Nº 0347/24' },
      { key: 'from', label: 'Responsável', example: 'Del. Souza' },
      { key: 'stamp', label: 'Carimbo', example: 'Sigiloso' },
    ],
    sample: {
      title: 'Relatório da trilha',
      body: 'Pegadas descalças seguem para dentro da mata.',
      meta: { caseNumber: 'Nº 0347/24', from: 'Del. Souza', stamp: 'Sigiloso' },
    },
  },
  email: {
    label: 'E-mail',
    title: 'Assunto',
    fresh: 'Novo e-mail',
    fields: [
      { key: 'from', label: 'De', example: 'desconhecido@mail.com' },
      { key: 'to', label: 'Para', example: 'rita@mail.com' },
      { key: 'date', label: 'Data e hora', example: '03:12' },
    ],
    sample: {
      title: 'Pare de investigar',
      body: 'Você tem até sexta-feira.',
      meta: { from: 'desconhecido@mail.com', to: 'rita@mail.com', date: '03:12' },
    },
  },
  celular: {
    label: 'Celular',
    title: 'Contato',
    fresh: 'Número desconhecido',
    fields: [{ key: 'date', label: 'Data e hora', example: 'Hoje, 03:12' }],
    sample: {
      title: 'Número desconhecido',
      body: 'Você ouviu o rádio?\n> Quem é você?\nNão volte lá.',
      meta: { date: 'Hoje, 03:12' },
    },
  },
};
