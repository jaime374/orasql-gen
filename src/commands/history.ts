import { Command } from 'commander';
import chalk from 'chalk';
import { readHistory, clearHistory } from '../utils/history';
import { copyToClipboard } from '../utils/clipboard';

export function registerHistory(program: Command): void {
  program
    .command('history')
    .description('Muestra el historial de queries generados')
    .option('-n, --last <n>', 'Mostrar los últimos N queries', '10')
    .option('--clear', 'Limpiar el historial')
    .option('--get <id>', 'Mostrar el SQL de una entrada específica por ID')
    .option('--clipboard <id>', 'Copiar el SQL de una entrada al portapapeles')
    .action((options: { last: string; clear?: boolean; get?: string; clipboard?: string }) => {
      if (options.clear) {
        clearHistory();
        console.log(chalk.green('\n✓ Historial limpiado.\n'));
        return;
      }

      const entries = readHistory();

      if (options.clipboard) {
        const id = parseInt(options.clipboard);
        const entry = entries.find((e) => e.id === id);
        if (!entry) {
          console.error(chalk.red(`\n✗ No se encontró la entrada con ID ${id}.\n`));
          process.exit(1);
        }
        copyToClipboard(entry.sql);
        console.log(chalk.green(`\n✓ SQL del ID ${id} copiado al portapapeles.\n`));
        return;
      }

      if (options.get) {
        const id = parseInt(options.get);
        const entry = entries.find((e) => e.id === id);
        if (!entry) {
          console.error(chalk.red(`\n✗ No se encontró la entrada con ID ${id}.\n`));
          process.exit(1);
        }
        console.log(chalk.bold.white(`\n[#${entry.id}] ${entry.command} — ${entry.table} — ${entry.timestamp}\n`));
        console.log(chalk.gray('─'.repeat(80)));
        console.log(chalk.yellow(entry.sql));
        console.log(chalk.gray('─'.repeat(80) + '\n'));
        return;
      }

      if (entries.length === 0) {
        console.log(chalk.gray('\nNo hay historial de queries todavía.\n'));
        return;
      }

      const n = parseInt(options.last);
      const recent = entries.slice(-n).reverse();

      console.log(chalk.bold.white(`\nÚltimos ${recent.length} queries generados:\n`));
      console.log(
        chalk.bold(`${'ID'.padEnd(6)}${'Comando'.padEnd(15)}${'Tabla'.padEnd(25)}Fecha`)
      );
      console.log(chalk.gray('─'.repeat(70)));

      for (const e of recent) {
        const date = new Date(e.timestamp).toLocaleString('es-MX');
        console.log(
          `${chalk.yellow(`#${e.id}`.padEnd(6))}${chalk.cyan(e.command.padEnd(15))}${chalk.white(e.table.padEnd(25))}${chalk.gray(date)}`
        );
      }

      console.log(chalk.gray(`\nTip: usa --get <ID> para ver el SQL completo, --clipboard <ID> para copiar.\n`));
    });
}
