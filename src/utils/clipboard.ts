import { execSync } from 'child_process';

export function copyToClipboard(text: string): void {
  try {
    execSync('pbcopy', { input: text });
  } catch {
    throw new Error('No se pudo copiar al portapapeles. Asegúrate de estar en macOS.');
  }
}
