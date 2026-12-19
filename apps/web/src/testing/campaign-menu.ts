import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** Abre uma parte da campanha que, no celular (a tela dos testes), fica dentro de "Mais". */
export async function openFromMore(
  user: UserEvent,
  section: 'Mural' | 'Navio' | 'Acervo' | 'Consulta' | 'Ajustes',
) {
  await user.click(await screen.findByRole('button', { name: /^Mais/ }));
  await user.click(await screen.findByRole('menuitem', { name: section }));
}
