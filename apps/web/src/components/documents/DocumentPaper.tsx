import {
  parseConversation,
  type DocumentContent,
  type DocumentMetaKey,
  type DocumentTemplate,
} from '@tabula/domain';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TEMPLATE_INFO } from './document-templates';
import './paper.css';

/** Um documento no papel do modelo dele. Detalhe vazio não aparece. */
export function DocumentPaper({
  document,
  className,
}: {
  document: DocumentContent;
  className?: string;
}) {
  const { template, title, body } = document;
  const detail = (key: DocumentMetaKey) =>
    TEMPLATE_INFO[template].fields.some((field) => field.key === key)
      ? document.meta?.[key]?.trim()
      : undefined;
  return (
    <article lang="pt-BR" className={cn('papel', `papel-${template}`, className)}>
      <div>{FACES[template]({ title, body, detail })}</div>
    </article>
  );
}

interface FaceProps {
  title: string;
  body: string;
  detail: (key: DocumentMetaKey) => string | undefined;
}

const Line = ({ className, children }: { className: string; children: ReactNode }) =>
  children ? <p className={className}>{children}</p> : null;

const FACES: Record<DocumentTemplate, (props: FaceProps) => ReactNode> = {
  pergaminho: ({ title, body, detail }) => (
    <>
      <h3>{title}</h3>
      <p className="texto">{body}</p>
      <Line className="assina">{detail('from')}</Line>
    </>
  ),
  carta: ({ title, body, detail }) => (
    <>
      <Line className="data">{detail('date')}</Line>
      <h3>{title}</h3>
      <p className="texto">{body}</p>
      <Line className="assina">{detail('from')}</Line>
    </>
  ),
  jornal: ({ title, body, detail }) => (
    <>
      <Line className="nome">{detail('publication')}</Line>
      <Line className="data">{detail('date')}</Line>
      <h3>{title}</h3>
      <p className="texto">{body}</p>
    </>
  ),
  policial: ({ title, body, detail }) => (
    <>
      <Line className="carimbo">{detail('stamp')}</Line>
      <h3>{title}</h3>
      <Details
        items={[
          ['Caso', detail('caseNumber')],
          ['Responsável', detail('from')],
        ]}
      />
      <p className="texto">{body}</p>
    </>
  ),
  email: ({ title, body, detail }) => (
    <>
      <header>
        <h3>{title}</h3>
        <Details
          items={[
            ['De', detail('from')],
            ['Para', detail('to')],
          ]}
        />
        <Line className="data">{detail('date')}</Line>
      </header>
      <p className="texto">{body}</p>
    </>
  ),
  celular: ({ title, body, detail }) => (
    <>
      <header>
        <h3>{title}</h3>
        <Line className="data">{detail('date')}</Line>
      </header>
      <ul>
        {parseConversation(body).map((message, index) => (
          <li key={index} className={message.mine ? 'minha' : undefined}>
            {message.text}
          </li>
        ))}
      </ul>
    </>
  ),
};

function Details({ items }: { items: readonly (readonly [string, string | undefined])[] }) {
  const filled = items.filter(([, value]) => value);
  if (filled.length === 0) return null;
  return (
    <dl>
      {filled.map(([label, value]) => (
        <div key={label}>
          <dt>{label}:</dt> <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** O começo do papel, em miniatura. Só para reconhecer: quem usa escreve o nome ao lado. */
export function DocumentThumb({
  document,
  className,
}: {
  document: DocumentContent;
  className?: string;
}) {
  return (
    <div aria-hidden className={cn('relative overflow-hidden bg-[#0e0d0c]', className)}>
      <div className="absolute top-0 left-0 w-[200%] origin-top-left scale-50 px-5 pt-5 select-none">
        {/* O começo basta: um texto longo não pesa na lista. */}
        <DocumentPaper
          document={{ ...document, body: document.body.slice(0, 400) }}
          className="mx-auto"
        />
      </div>
    </div>
  );
}
