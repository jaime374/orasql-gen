import { Command } from 'commander';
import chalk from 'chalk';
import { loadConfig } from '../utils/config';
import { getConnection, closeConnection } from '../core/connection';
import oracledb from 'oracledb';

export function registerSchemas(program: Command): void {
  program
    .command('schemas')
    .description('Lista los schemas disponibles y busca en cuál schema está una tabla')
    .option('-t, --tabla <tabla>', 'Buscar en qué schema existe esta tabla')
    .action(async (options: { tabla?: string }) => {
      let connection;
      try {
        const config = loadConfig();
        connection = await getConnection(config);

        if (options.tabla) {
          // Buscar en qué schema está la tabla
          const upperTabla = options.tabla.toUpperCase();
          const result = await connection.execute<any[]>(
            `SELECT OWNER, TABLE_NAME, NUM_ROWS
             FROM ALL_TABLES
             WHERE TABLE_NAME = :tbl
             ORDER BY OWNER`,
            { tbl: upperTabla },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
          );

          if (!result.rows || result.rows.length === 0) {
            console.log(chalk.red(`\n✗ Tabla "${upperTabla}" no encontrada en ningún schema accesible.\n`));
          } else {
            console.log(chalk.bold.white(`\nTabla "${upperTabla}" encontrada en:\n`));
            for (const row of result.rows as any[]) {
              console.log(`  ${chalk.yellow(row.OWNER)}  ${chalk.gray(`(filas aprox: ${row.NUM_ROWS ?? 'N/A'})`)}`);
            }
            console.log(chalk.gray(`\nUsa ese valor en "schema" dentro de tu .orasql\n`));
          }
        } else {
          // Listar todos los schemas accesibles
          const result = await connection.execute<any[]>(
            `SELECT DISTINCT OWNER
             FROM ALL_TABLES
             ORDER BY OWNER`,
            {},
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
          );

          console.log(chalk.bold.white(`\nSchemas accesibles con tu usuario:\n`));
          for (const row of (result.rows || []) as any[]) {
            console.log(`  ${chalk.yellow(row.OWNER)}`);
          }
          console.log(chalk.gray(`\nTip: usa --tabla <nombre> para encontrar en qué schema está una tabla específica\n`));
        }
      } catch (err: any) {
        console.error(chalk.red(`\n✗ Error: ${err.message}\n`));
        process.exit(1);
      } finally {
        if (connection) await closeConnection(connection);
      }
    });
}
