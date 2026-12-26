const KEY = 'tabula:ultima-ficha';

/** A última ficha aberta neste aparelho: é nela que o app do celular abre. */
export const lastSheet = (): string | null => localStorage.getItem(KEY);
export const rememberSheet = (id: string): void => localStorage.setItem(KEY, id);
