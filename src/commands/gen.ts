import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { loadConfig } from '../utils/config';
import { getConnection, closeConnection } from '../core/connection';
import { inspectTable, TableInfo } from '../core/inspector';
import { generateInsert } from '../generators/insert';
import { generateSelect } from '../generators/select';
import { generateUpdate } from '../generators/update';
import { generateInsertInteractive } from '../generators/interactive';
import { sortByDependencies } from '../utils/topology';
import { saveToHistory } from '../utils/history';
import { copyToClipboard } from '../utils/clipboard';

export function registerGen(program: Command): void {
  const gen = program
    .command('gen')
    .description('Genera sentencias SQL para una tabla Oracle');

  // gen insert <tabla>
  gen
    .command('insert <tabla>')
    .description('Genera un template INSERT con todos los campos de la tabla')
    .option('-s, --schema <schema>', 'Schema a usar (sobreescribe el del archivo .orasql)')
    .option('-o, --output <archivo>', 'Guardar el resultado en un archivo .sql')
    .option('-r, --related <tablas>', 'Tablas relacionadas separadas por coma (ej: USUARIOROL,OTRATABLA)')
    .option('-i, --interactive', 'Modo interactivo: pide el valor de cada campo')
    .option('--clipboard', 'Copiar el SQL al portapapeles')
    .action(async (tabla: string, options: { schema?: string; output?: string; related?: string; interactive?: boolean; clipboard?: boolean }) => {
      let connection;
      try {
        const config = loadConfig();
        const schema = options.schema ?? config.schema;
        const sid = config.sid ?? config.serviceName ?? '';

        console.log(chalk.cyan(`\nConectando a Oracle ${config.host}:${config.port}/${sid}...`));
        connection = await getConnection(config);
        console.log(chalk.green('✓ Conectado\n'));

        // Inspeccionar tabla principal
        console.log(chalk.cyan(`Inspeccionando ${schema}.${tabla.toUpperCase()}...`));
        const mainTable = await inspectTable(connection, tabla, schema);

        // Inspeccionar tablas relacionadas
        const relatedNames = options.related
          ? options.related.split(',').map((t) => t.trim()).filter(Boolean)
          : [];

        const relatedTables: TableInfo[] = [];
        for (const relName of relatedNames) {
          console.log(chalk.cyan(`Inspeccionando ${schema}.${relName.toUpperCase()}...`));
          relatedTables.push(await inspectTable(connection, relName, schema));
        }

        await closeConnection(connection);
        connection = undefined;

        // Ordenar todas las tablas por dependencias FK
        const allTables = [mainTable, ...relatedTables];
        const ordered = relatedNames.length > 0 ? sortByDependencies(allTables) : allTables;

        let sql = '';

        if (options.interactive) {
          // Modo interactivo: pedir valores campo por campo
          for (const t of ordered) {
            sql += await generateInsertInteractive(t);
            sql += '\n';
          }
        } else {
          // Modo template: generar con placeholders
          for (const t of ordered) {
            sql += generateInsert(t);
            sql += '\n';
          }
        }

        // Guardar en historial
        saveToHistory('gen insert', tabla, sql);

        if (options.output) {
          const outputPath = path.resolve(process.cwd(), options.output);
          fs.writeFileSync(outputPath, sql, 'utf-8');
          console.log(chalk.green(`\n✓ INSERT(s) guardado(s) en: ${outputPath}\n`));
        } else if (options.clipboard) {
          copyToClipboard(sql);
          console.log(chalk.green('\n✓ SQL copiado al portapapeles.\n'));
        } else {
          console.log(chalk.bold.white('\n-- SQL Generado:'));
          console.log(chalk.gray('─'.repeat(80)));
          console.log(chalk.yellow(sql));
          console.log(chalk.gray('─'.repeat(80)));
          if (relatedNames.length > 0) {
            console.log(chalk.gray(`Tablas en orden de inserción: ${ordered.map((t) => t.name).join(' → ')}\n`));
          }
          console.log(chalk.gray('Tip: usa --output archivo.sql o --clipboard para otras opciones de salida\n'));
        }
      } catch (err: any) {
        console.error(chalk.red(`\n✗ Error: ${err.message}\n`));
        process.exit(1);
      } finally {
        if (connection) await closeConnection(connection);
      }
    });

  // gen select <tabla>
  gen
    .command('select <tabla>')
    .description('Genera un SELECT con JOINs automáticos basados en las FKs')
    .option('-s, --schema <schema>', 'Schema a usar (sobreescribe el del archivo .orasql)')
    .option('-o, --output <archivo>', 'Guardar el resultado en un archivo .sql')
    .option('-r, --related <tablas>', 'Tablas adicionales para incluir en los JOINs')
    .option('--clipboard', 'Copiar el SQL al portapapeles')
    .action(async (tabla: string, options: { schema?: string; output?: string; related?: string; clipboard?: boolean }) => {
      let connection;
      try {
        const config = loadConfig();
        const schema = options.schema ?? config.schema;
        const sid = config.sid ?? config.serviceName ?? '';

        console.log(chalk.cyan(`\nConectando a Oracle ${config.host}:${config.port}/${sid}...`));
        connection = await getConnection(config);
        console.log(chalk.green('✓ Conectado\n'));

        console.log(chalk.cyan(`Inspeccionando ${schema}.${tabla.toUpperCase()}...`));
        const mainTable = await inspectTable(connection, tabla, schema);

        const relatedNames = options.related
          ? options.related.split(',').map((t) => t.trim()).filter(Boolean)
          : [];

        const relatedTables: TableInfo[] = [];
        for (const relName of relatedNames) {
          console.log(chalk.cyan(`Inspeccionando ${schema}.${relName.toUpperCase()}...`));
          relatedTables.push(await inspectTable(connection, relName, schema));
        }

        await closeConnection(connection);
        connection = undefined;

        const sql = generateSelect(mainTable, relatedTables);

        saveToHistory('gen select', tabla, sql);

        if (options.output) {
          const outputPath = path.resolve(process.cwd(), options.output);
          fs.writeFileSync(outputPath, sql, 'utf-8');
          console.log(chalk.green(`\n✓ SELECT guardado en: ${outputPath}\n`));
        } else if (options.clipboard) {
          copyToClipboard(sql);
          console.log(chalk.green('\n✓ SQL copiado al portapapeles.\n'));
        } else {
          console.log(chalk.bold.white('\n-- SQL Generado:'));
          console.log(chalk.gray('─'.repeat(80)));
          console.log(chalk.yellow(sql));
          console.log(chalk.gray('─'.repeat(80) + '\n'));
        }
      } catch (err: any) {
        console.error(chalk.red(`\n✗ Error: ${err.message}\n`));
        process.exit(1);
      } finally {
        if (connection) await closeConnection(connection);
      }
    });

  // gen update <tabla>
  gen
    .command('update <tabla>')
    .description('Genera un template UPDATE por PK para la tabla')
    .option('-s, --schema <schema>', 'Schema a usar')
    .option('-o, --output <archivo>', 'Guardar en un archivo .sql')
    .option('--clipboard', 'Copiar al portapapeles')
    .action(async (tabla: string, options: { schema?: string; output?: string; clipboard?: boolean }) => {
      let connection;
      try {
        const config = loadConfig();
        const schema = options.schema ?? config.schema;
        const sid = config.sid ?? config.serviceName ?? '';

        console.log(chalk.cyan(`\nConectando a Oracle ${config.host}:${config.port}/${sid}...`));
        connection = await getConnection(config);
        console.log(chalk.green('✓ Conectado\n'));

        console.log(chalk.cyan(`Inspeccionando ${schema}.${tabla.toUpperCase()}...`));
        const tableInfo = await inspectTable(connection, tabla, schema);
        await closeConnection(connection);
        connection = undefined;

        const sql = generateUpdate(tableInfo);
        saveToHistory('gen update', tabla, sql);

        if (options.output) {
          const outputPath = path.resolve(process.cwd(), options.output);
          fs.writeFileSync(outputPath, sql, 'utf-8');
          console.log(chalk.green(`\n✓ UPDATE guardado en: ${outputPath}\n`));
        } else if (options.clipboard) {
          copyToClipboard(sql);
          console.log(chalk.green('\n✓ SQL copiado al portapapeles.\n'));
        } else {
          console.log(chalk.bold.white('\n-- SQL Generado:'));
          console.log(chalk.gray('─'.repeat(80)));
          console.log(chalk.yellow(sql));
          console.log(chalk.gray('─'.repeat(80) + '\n'));
        }
      } catch (err: any) {
        console.error(chalk.red(`\n✗ Error: ${err.message}\n`));
        process.exit(1);
      } finally {
        if (connection) await closeConnection(connection);
      }
    });

  // gen script <tabla> — SELECT + INSERT + UPDATE juntos
  gen
    .command('script <tabla>')
    .description('Genera el script completo (SELECT + INSERT + UPDATE) para una entidad')
    .option('-s, --schema <schema>', 'Schema a usar')
    .option('-r, --related <tablas>', 'Tablas relacionadas separadas por coma')
    .option('-o, --output <archivo>', 'Guardar en un archivo .sql')
    .option('--clipboard', 'Copiar al portapapeles')
    .action(async (tabla: string, options: { schema?: string; related?: string; output?: string; clipboard?: boolean }) => {
      let connection;
      try {
        const config = loadConfig();
        const schema = options.schema ?? config.schema;
        const sid = config.sid ?? config.serviceName ?? '';

        console.log(chalk.cyan(`\nConectando a Oracle ${config.host}:${config.port}/${sid}...`));
        connection = await getConnection(config);
        console.log(chalk.green('✓ Conectado\n'));

        console.log(chalk.cyan(`Inspeccionando ${schema}.${tabla.toUpperCase()}...`));
        const mainTable = await inspectTable(connection, tabla, schema);

        const relatedNames = options.related
          ? options.related.split(',').map((t) => t.trim()).filter(Boolean)
          : [];
        const relatedTables: TableInfo[] = [];
        for (const relName of relatedNames) {
          console.log(chalk.cyan(`Inspeccionando ${schema}.${relName.toUpperCase()}...`));
          relatedTables.push(await inspectTable(connection, relName, schema));
        }
        await closeConnection(connection);
        connection = undefined;

        const divider = (label: string) =>
          `\n-- ${'─'.repeat(30)} ${label} ${'─'.repeat(30)}\n`;

        const allTables = [mainTable, ...relatedTables];
        const ordered = relatedNames.length > 0 ? sortByDependencies(allTables) : allTables;

        let sql = `-- SCRIPT COMPLETO: ${schema}.${mainTable.name}\n`;
        sql += `-- Generado: ${new Date().toLocaleString('es-MX')}\n`;
        sql += divider('SELECT');
        sql += generateSelect(mainTable, relatedTables);
        sql += divider('INSERT');
        for (const t of ordered) sql += generateInsert(t) + '\n';
        sql += divider('UPDATE');
        for (const t of ordered) sql += generateUpdate(t) + '\n';

        saveToHistory('gen script', tabla, sql);

        if (options.output) {
          const outputPath = path.resolve(process.cwd(), options.output);
          fs.writeFileSync(outputPath, sql, 'utf-8');
          console.log(chalk.green(`\n✓ Script guardado en: ${outputPath}\n`));
        } else if (options.clipboard) {
          copyToClipboard(sql);
          console.log(chalk.green('\n✓ Script copiado al portapapeles.\n'));
        } else {
          console.log(chalk.bold.white('\n-- Script Completo:'));
          console.log(chalk.gray('─'.repeat(80)));
          console.log(chalk.yellow(sql));
          console.log(chalk.gray('─'.repeat(80) + '\n'));
        }
      } catch (err: any) {
        console.error(chalk.red(`\n✗ Error: ${err.message}\n`));
        process.exit(1);
      } finally {
        if (connection) await closeConnection(connection);
      }
    });
}
