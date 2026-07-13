import { Command } from 'commander';
import chalk from 'chalk';
import { loadConfig } from '../utils/config';
import { getConnection, closeConnection } from '../core/connection';
import { inspectTable, ColumnInfo } from '../core/inspector';

export function registerInspect(program: Command): void {
  program
    .command('inspect <tabla>')
    .description('Muestra la estructura de una tabla Oracle (columnas, tipos, PKs, FKs, secuencias)')
    .option('-s, --schema <schema>', 'Schema a usar (sobreescribe el del archivo .orasql)')
    .action(async (tabla: string, options: { schema?: string }) => {
      let connection;
      try {
        const config = loadConfig();
        const schema = options.schema ?? config.schema;

        console.log(chalk.cyan(`\nConectando a Oracle ${config.host}:${config.port}/${config.sid}...`));
        connection = await getConnection(config);
        console.log(chalk.green('✓ Conectado\n'));

        const tableInfo = await inspectTable(connection, tabla, schema);

        // Header
        console.log(chalk.bold.white(`Tabla: ${chalk.yellow(tableInfo.schema)}.${chalk.yellow(tableInfo.name)}`));
        console.log(chalk.gray(`${'─'.repeat(80)}`));

        // Column headers
        const col1 = 'Columna'.padEnd(30);
        const col2 = 'Tipo'.padEnd(22);
        const col3 = 'Null'.padEnd(6);
        const col4 = 'Flags';
        console.log(chalk.bold(`${col1}${col2}${col3}${col4}`));
        console.log(chalk.gray(`${'─'.repeat(80)}`));

        // Rows
        for (const col of tableInfo.columns) {
          const flags = buildFlags(col);
          const typeStr = formatType(col);
          const nullStr = col.nullable ? 'YES' : 'NO';

          const name = col.name.padEnd(30);
          const type = typeStr.padEnd(22);
          const nullable = (col.nullable ? chalk.gray(nullStr) : chalk.red(nullStr)).padEnd(15);

          console.log(`${chalk.white(name)}${chalk.cyan(type)}${nullable}${flags}`);
        }

        console.log(chalk.gray(`${'─'.repeat(80)}`));
        console.log(chalk.gray(`Total: ${tableInfo.columns.length} columnas\n`));
      } catch (err: any) {
        console.error(chalk.red(`\n✗ Error: ${err.message}\n`));
        process.exit(1);
      } finally {
        if (connection) await closeConnection(connection);
      }
    });
}

function formatType(col: ColumnInfo): string {
  if (col.dataType === 'NUMBER' && col.dataPrecision !== null) {
    return `NUMBER(${col.dataPrecision}${col.dataScale ? `,${col.dataScale}` : ''})`;
  }
  if (['VARCHAR2', 'CHAR', 'NVARCHAR2'].includes(col.dataType) && col.dataLength) {
    return `${col.dataType}(${col.dataLength})`;
  }
  return col.dataType;
}

function buildFlags(col: ColumnInfo): string {
  const flags: string[] = [];
  if (col.isPrimaryKey) flags.push(chalk.yellow('[PK]'));
  if (col.isForeignKey) flags.push(chalk.blue(`[FK→${col.referencedTable}]`));
  if (col.sequence) flags.push(chalk.magenta(`[SEQ:${col.sequence}]`));
  if (col.dataDefault && !col.sequence) flags.push(chalk.gray(`[DEFAULT:${col.dataDefault.trim()}]`));
  return flags.join(' ');
}
