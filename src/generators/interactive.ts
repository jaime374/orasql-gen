import * as readline from 'readline';
import chalk from 'chalk';
import { TableInfo, ColumnInfo } from '../core/inspector';

const DATE_TYPES = new Set(['DATE', 'TIMESTAMP', 'TIMESTAMP WITH TIME ZONE', 'TIMESTAMP WITH LOCAL TIME ZONE']);
const NUMBER_TYPES = new Set(['NUMBER', 'INTEGER', 'FLOAT', 'BINARY_FLOAT', 'BINARY_DOUBLE']);

export async function generateInsertInteractive(table: TableInfo): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q: string): Promise<string> =>
    new Promise((resolve) => rl.question(q, resolve));

  console.log(chalk.bold.cyan(`\nModo interactivo — ${table.schema}.${table.name}`));
  console.log(chalk.gray('Presiona Enter para aceptar el valor por defecto entre [ ]\n'));

  const values: string[] = [];
  const columnNames: string[] = table.columns.map((c) => c.name);

  for (const col of table.columns) {
    const defaultValue = getDefaultValue(col);
    const typeHint = formatTypeHint(col);
    const flagHint = buildFlagHint(col);

    // Columnas automáticas no necesitan input
    if (isAutomatic(col)) {
      console.log(`  ${chalk.gray(col.name.padEnd(25))} ${chalk.magenta(defaultValue)}  ${chalk.gray('(automático)')}`);
      values.push(defaultValue);
      continue;
    }

    const prompt = `  ${chalk.white(col.name.padEnd(25))} ${chalk.gray(typeHint)} ${flagHint} [${chalk.yellow(defaultValue)}]: `;
    const input = (await ask(prompt)).trim();
    const finalValue = input === '' ? defaultValue : formatInput(input, col);
    values.push(finalValue);
  }

  rl.close();

  // Construir el INSERT con los valores ingresados
  const columns = columnNames.join(',\n  ');
  const vals = values.join(',\n  ');

  return (
    `-- INSERT interactivo para ${table.schema}.${table.name}\n` +
    `INSERT INTO ${table.schema}.${table.name} (\n` +
    `  ${columns}\n` +
    `) VALUES (\n` +
    `  ${vals}\n` +
    `);\n`
  );
}

function isAutomatic(col: ColumnInfo): boolean {
  return (col.isPrimaryKey && !!col.sequence) ||
    (!!col.dataDefault && col.dataDefault.trim().toUpperCase().startsWith('SYS'));
}

function getDefaultValue(col: ColumnInfo): string {
  if (col.isPrimaryKey && col.sequence) return `${col.sequence}.NEXTVAL`;
  if (col.dataDefault) return col.dataDefault.trim();
  if (DATE_TYPES.has(col.dataType)) return col.nullable ? 'NULL' : 'SYSDATE';
  if (col.nullable) return 'NULL';
  return '';
}

function formatTypeHint(col: ColumnInfo): string {
  if (col.dataType === 'NUMBER' && col.dataPrecision) return `(NUMBER)`;
  if (['VARCHAR2', 'CHAR'].includes(col.dataType)) return `(VARCHAR2)`;
  return `(${col.dataType})`;
}

function buildFlagHint(col: ColumnInfo): string {
  const flags: string[] = [];
  if (col.isForeignKey) flags.push(chalk.blue(`FK→${col.referencedTable}`));
  if (!col.nullable) flags.push(chalk.red('requerido'));
  return flags.join(' ');
}

function formatInput(input: string, col: ColumnInfo): string {
  if (input.toUpperCase() === 'NULL') return 'NULL';
  if (input.toUpperCase() === 'SYSDATE') return 'SYSDATE';
  // Si es número, no agregar comillas
  if (NUMBER_TYPES.has(col.dataType) && !isNaN(Number(input))) return input;
  // Strings → agregar comillas simples
  return `'${input.replace(/'/g, "''")}'`;
}
