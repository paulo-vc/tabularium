import { calendarFile, googleCalendarUrl, type SessionDate } from '@tabula/domain';
import { CalendarArrowDownIcon } from 'lucide-react';
import { toast } from 'sonner';
import { slugify } from '@/app/files';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { downloadFile } from '@/lib/browser-files';
import { isAndroidApp, openExternal } from '@/lib/open-external';

/** Leva a sessão para a agenda da pessoa: pelo Google Agenda ou por um arquivo. */
export function SaveToCalendar({ title, session }: { title: string; session: SessionDate }) {
  const google = () => {
    openExternal(googleCalendarUrl(title, session)).catch(() =>
      toast.error('Não foi possível abrir o Google Agenda'),
    );
  };
  const file = () =>
    void downloadFile({
      filename: `${slugify(title)}.ics`,
      content: calendarFile(title, session, Date.now()),
      type: 'text/calendar',
    });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Salvar na agenda" title="Salvar na agenda">
          <CalendarArrowDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={google}>Google Agenda</DropdownMenuItem>
        {/* No Android o app não tem onde salvar o arquivo. */}
        {!isAndroidApp() && (
          <DropdownMenuItem onSelect={file}>Arquivo para outra agenda (.ics)</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
