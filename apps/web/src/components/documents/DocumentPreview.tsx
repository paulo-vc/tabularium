import type { DocumentMeta, DocumentTemplate, SharedDocument } from '@tabula/domain';
import { cn } from '@/lib/utils';

export const DOCUMENT_TEMPLATE_LABELS: Record<DocumentTemplate, string> = {
  pergaminho: 'Pergaminho',
  carta: 'Carta',
  jornal: 'Jornal',
  policial: 'Ficha policial',
  email: 'E-mail',
  celular: 'Celular',
};

export interface DocumentPreviewData {
  template: DocumentTemplate;
  title: string;
  body: string;
  meta?: DocumentMeta | undefined;
}

interface ChatBubble {
  text: string;
  mine: boolean;
}

/**
 * Quebra o texto do modelo `celular` em balões. Se alguma linha começar com `>`, essas
 * viram mensagens enviadas (à direita) e as demais recebidas (à esquerda); sem `>`, alterna
 * automaticamente para que um texto colado já pareça uma conversa.
 */
function parseChatBubbles(body: string): ChatBubble[] {
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const hasExplicit = lines.some((line) => line.startsWith('>'));
  if (hasExplicit) {
    return lines.map((line) =>
      line.startsWith('>')
        ? { text: line.slice(1).trim(), mine: true }
        : { text: line, mine: false },
    );
  }
  const pieces =
    lines.length > 1
      ? lines
      : body
          .trim()
          .split(/(?<=[.!?])\s+/)
          .filter(Boolean);
  return pieces.map((text, index) => ({ text, mine: index % 3 === 2 }));
}

/**
 * Renderiza um documento no visual do modelo escolhido (pergaminho, carta, jornal, ficha
 * policial, e-mail ou conversa de celular). Usado na prévia ao vivo do Mestre, na lista do
 * jogador e no modo tela cheia.
 */
export function DocumentPreview({
  document,
  className,
}: {
  document: DocumentPreviewData | SharedDocument;
  className?: string;
}) {
  const { template, meta } = document;
  const title = document.title.trim() || 'Sem título';
  const body = document.body;

  if (template === 'pergaminho') {
    return (
      <article
        data-modelo="pergaminho"
        className={cn(
          'font-livro w-full max-w-[440px] rounded-md rounded-b-xl px-7 py-8 text-[1.0625rem] leading-relaxed whitespace-pre-wrap text-[#3b2a14] shadow-xl',
          className,
        )}
        style={{ background: 'radial-gradient(ellipse at center, #efdcae 55%, #c9a86a 100%)' }}
      >
        <h3 className="mb-3 text-center text-2xl font-normal italic">{title}</h3>
        <div>{body}</div>
        {meta?.from && <p className="mt-5 text-right text-sm italic">— {meta.from}</p>}
      </article>
    );
  }

  if (template === 'carta') {
    return (
      <article
        data-modelo="carta"
        className={cn(
          'font-livro w-full max-w-[440px] rounded-xs px-7 py-7 text-[1.0625rem] leading-[28px] whitespace-pre-wrap text-[#1f2a44] italic shadow-xl',
          className,
        )}
        style={{
          background: '#f7f1e3 repeating-linear-gradient(transparent 0 27px, #c9d6e6 27px 28px)',
        }}
      >
        {meta?.date && <p className="mb-1 text-right text-sm not-italic opacity-75">{meta.date}</p>}
        <h3 className="mb-2 text-xl font-bold">{title}</h3>
        {meta?.to && <p className="mb-2">{meta.to}</p>}
        <div>{body}</div>
        {meta?.from && <p className="mt-4 text-right font-semibold">{meta.from}</p>}
      </article>
    );
  }

  if (template === 'jornal') {
    return (
      <article
        data-modelo="jornal"
        className={cn(
          'font-livro w-full max-w-[460px] rounded-xs bg-[#e8e3d6] px-5 py-4 text-[0.9375rem] leading-snug text-[#1a1a1a] shadow-xl',
          className,
        )}
      >
        <div className="border-b-4 border-double border-[#1a1a1a] pb-1 text-center text-2xl font-bold tracking-tight">
          {meta?.publication || 'Gazeta do Vale'}
        </div>
        <div className="mb-3 border-b border-[#1a1a1a] py-1 text-center text-[0.7rem] tracking-wide uppercase opacity-80">
          {meta?.date || 'Edição especial'}
        </div>
        <h3 className="mb-2 text-xl leading-tight font-bold">{title}</h3>
        <div className="text-justify whitespace-pre-wrap sm:columns-2 sm:gap-5">{body}</div>
      </article>
    );
  }

  if (template === 'policial') {
    return (
      <article
        data-modelo="policial"
        className={cn(
          'font-mono relative w-full max-w-[460px] rounded-xs bg-[#e4dcc6] p-6 text-sm leading-relaxed whitespace-pre-wrap text-[#222] shadow-xl',
          className,
        )}
      >
        <span className="pointer-events-none absolute top-4 right-4 -rotate-12 border-[3px] border-[#b3261e] px-2 py-0.5 text-xs font-bold tracking-widest text-[#b3261e] uppercase opacity-80">
          {meta?.stamp || 'SIGILOSO'}
        </span>
        <h3 className="mb-3 border-b border-[#222] pb-2 pr-24 text-base font-bold uppercase">
          {title}
        </h3>
        {(meta?.to || meta?.from || meta?.date) && (
          <dl className="mb-3 space-y-0.5 text-xs opacity-85">
            {meta.to && (
              <div>
                <dt className="inline font-semibold">Caso: </dt>
                <dd className="inline">{meta.to}</dd>
              </div>
            )}
            {meta.from && (
              <div>
                <dt className="inline font-semibold">Responsável: </dt>
                <dd className="inline">{meta.from}</dd>
              </div>
            )}
            {meta.date && (
              <div>
                <dt className="inline font-semibold">Data: </dt>
                <dd className="inline">{meta.date}</dd>
              </div>
            )}
          </dl>
        )}
        <div>{body}</div>
      </article>
    );
  }

  if (template === 'email') {
    return (
      <article
        data-modelo="email"
        className={cn(
          'w-full max-w-[460px] overflow-hidden rounded-md bg-white text-[0.9375rem] leading-relaxed text-[#222] shadow-xl',
          className,
        )}
      >
        <header className="border-b border-[#e0e3e7] bg-[#f1f3f4] px-4 py-3 text-xs leading-relaxed text-[#555]">
          <h3 className="mb-1 text-base font-semibold text-[#1a1a1a]">{title}</h3>
          <div>
            <span className="font-medium text-[#333]">De:</span>{' '}
            {meta?.from || 'desconhecido@mail.com'}
          </div>
          <div>
            <span className="font-medium text-[#333]">Para:</span> {meta?.to || 'você'}
          </div>
          {meta?.date && <div className="mt-0.5 text-[0.7rem] opacity-80">{meta.date}</div>}
        </header>
        <div className="px-4 py-4 whitespace-pre-wrap">{body}</div>
      </article>
    );
  }

  const bubbles = parseChatBubbles(body);
  return (
    <article
      data-modelo="celular"
      className={cn(
        'w-full max-w-[320px] rounded-[22px] border-[6px] border-[#262421] bg-[#0f1720] p-3.5 text-[0.9375rem] leading-snug text-[#e8eef4] shadow-xl',
        className,
      )}
    >
      <header className="mb-3 border-b border-white/10 pb-2 text-center">
        <h3 className="text-sm font-semibold text-[#e8eef4]">{title}</h3>
        {meta?.date && <p className="text-[0.7rem] text-[#9fb0c0]">{meta.date}</p>}
      </header>
      <div className="space-y-1.5">
        {bubbles.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#9fb0c0]">Sem mensagens</p>
        ) : (
          bubbles.map((bubble, index) => (
            <div
              key={index}
              className={cn(
                'rounded-2xl px-3 py-2 whitespace-pre-wrap',
                bubble.mine
                  ? 'ml-9 rounded-br-xs bg-[#2f6d4f] text-[#f0faf5]'
                  : 'mr-9 rounded-bl-xs bg-[#22303d] text-[#e8eef4]',
              )}
            >
              {bubble.text}
            </div>
          ))
        )}
      </div>
    </article>
  );
}
