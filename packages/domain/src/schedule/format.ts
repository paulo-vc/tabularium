import { SESSION_SPAN_MS, type SessionDate } from './schema';

export const WEEKDAYS = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
] as const;
export const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

const midnight = (at: number, days = 0) => {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime();
};

/** "às 20h", "às 19h30", "à 1h". */
export function sessionHour(at: number): string {
  const date = new Date(at);
  const minutes = date.getMinutes();
  const hour = date.getHours();
  const text = `${hour}h${minutes ? String(minutes).padStart(2, '0') : ''}`;
  return `${hour === 1 ? 'à' : 'às'} ${text}`;
}

/** "hoje às 20h", "sábado às 20h", "sábado, 14 de março, às 20h". */
export function sessionWhen(at: number, now: number): string {
  const day = midnight(at);
  const hour = sessionHour(at);
  if (day === midnight(now)) return `hoje ${hour}`;
  if (day === midnight(now, 1)) return `amanhã ${hour}`;
  if (day > now && day < midnight(now, 7)) return `${WEEKDAYS[new Date(at).getDay()]} ${hour}`;
  return sessionDate(at, now);
}

/** "sábado, 14 de março, às 20h": por extenso, para o que será lido depois. */
export function sessionDate(at: number, now: number): string {
  const date = new Date(at);
  const year =
    date.getFullYear() === new Date(now).getFullYear() ? '' : ` de ${date.getFullYear()}`;
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}${year}, ${sessionHour(at)}`;
}

export const monthName = (month: number): string => MONTHS[month] ?? '';

/** 20260314T230000Z, em UTC: a agenda converte para o fuso de quem abre. */
const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d{3}/g, '');

const escapeText = (text: string) =>
  text.replace(/([\\;,])/g, '\\$1').replace(/\r\n|\r|\n/g, '\\n');

/** Quantos bytes uma letra ocupa em UTF-8. */
function utf8Size(char: string): number {
  const code = char.codePointAt(0) ?? 0;
  return code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
}

/** Linhas de até 75 bytes, como o formato pede, sem partir uma letra no meio. */
function fold(line: string): string {
  let size = 0;
  let folded = '';
  for (const char of line) {
    const bytes = utf8Size(char);
    if (size + bytes > 74) {
      folded += '\r\n ';
      size = 1;
    }
    folded += char;
    size += bytes;
  }
  return folded;
}

/** Arquivo de agenda (.ics). Abrir de novo a mesma sessão atualiza o evento, sem duplicar. */
export function calendarFile(title: string, session: SessionDate, now: number): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tabularium//Agenda//PT',
    'BEGIN:VEVENT',
    `UID:${session.id}@tabularium`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(session.at)}`,
    `DTEND:${stamp(session.at + SESSION_SPAN_MS / 2)}`,
    `SUMMARY:${escapeText(title)}`,
    ...(session.note ? [`DESCRIPTION:${escapeText(session.note)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}

/** Endereço que abre o Google Agenda com a sessão preenchida, para a pessoa salvar. */
export function googleCalendarUrl(title: string, session: SessionDate): string {
  const params = {
    action: 'TEMPLATE',
    text: title,
    dates: `${stamp(session.at)}/${stamp(session.at + SESSION_SPAN_MS / 2)}`,
    ...(session.note && { details: session.note }),
  };
  const query = Object.entries(params).map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  return `https://calendar.google.com/calendar/render?${query.join('&')}`;
}
