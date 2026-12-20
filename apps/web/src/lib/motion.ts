/** Animações do app neste aparelho: ligadas, a não ser que a pessoa ou o sistema as desligue. */
const KEY = 'tabula:animacoes';

export function motionEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'desligadas';
  } catch {
    return true;
  }
}

export function setMotion(enabled: boolean): void {
  try {
    if (enabled) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'desligadas');
  } catch {
    // Sem armazenamento: vale até fechar o app.
  }
  applyMotion(enabled);
}

/** O CSS lê a classe; as trocas de tela também. */
export function applyMotion(enabled: boolean = motionEnabled()): void {
  document.documentElement.classList.toggle('sem-animacao', !enabled);
}

/** Vale animar agora? Conta também a preferência do sistema operacional. */
export const canAnimate = (): boolean =>
  !document.documentElement.classList.contains('sem-animacao') &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
