import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { loadConfig } from '../utils/config';
import { saveProfile, readProfiles, getProfile, deleteProfile } from '../utils/profiles';

const ORASQL_FILE = path.resolve(process.cwd(), '.orasql');

export function registerProfile(program: Command): void {
  const profile = program
    .command('profile')
    .description('Gestiona perfiles de conexión (DEV, QA, PROD, etc.)');

  // profile save <nombre>
  profile
    .command('save <nombre>')
    .description('Guarda la configuración actual de .orasql como un perfil')
    .action((nombre: string) => {
      try {
        const config = loadConfig();
        saveProfile(nombre.toUpperCase(), config);
        console.log(chalk.green(`\n✓ Perfil "${nombre.toUpperCase()}" guardado.\n`));
      } catch (err: any) {
        console.error(chalk.red(`\n✗ Error: ${err.message}\n`));
        process.exit(1);
      }
    });

  // profile use <nombre>
  profile
    .command('use <nombre>')
    .description('Carga un perfil guardado y lo aplica al .orasql actual')
    .action((nombre: string) => {
      const found = getProfile(nombre.toUpperCase());
      if (!found) {
        console.error(chalk.red(`\n✗ Perfil "${nombre.toUpperCase()}" no encontrado.\n`));
        console.log(chalk.gray('Usa "orasql-gen profile list" para ver los perfiles disponibles.\n'));
        process.exit(1);
      }
      fs.writeFileSync(ORASQL_FILE, JSON.stringify(found.config, null, 2), 'utf-8');
      const id = found.config.serviceName ?? found.config.sid ?? '';
      console.log(chalk.green(`\n✓ Perfil "${found.name}" activado.`));
      console.log(chalk.gray(`  Host: ${found.config.host}:${found.config.port}/${id}`));
      console.log(chalk.gray(`  Schema: ${found.config.schema}\n`));
    });

  // profile list
  profile
    .command('list')
    .description('Lista todos los perfiles guardados')
    .action(() => {
      const profiles = readProfiles();
      if (profiles.length === 0) {
        console.log(chalk.gray('\nNo hay perfiles guardados todavía.\n'));
        console.log(chalk.gray('Usa "orasql-gen profile save <nombre>" para guardar uno.\n'));
        return;
      }

      console.log(chalk.bold.white('\nPerfiles de conexión guardados:\n'));
      console.log(chalk.bold(`${'Nombre'.padEnd(15)}${'Host'.padEnd(30)}${'Schema'.padEnd(20)}Guardado`));
      console.log(chalk.gray('─'.repeat(80)));

      for (const p of profiles) {
        const id = p.config.serviceName ?? p.config.sid ?? '';
        const host = `${p.config.host}:${p.config.port}/${id}`;
        const date = new Date(p.savedAt).toLocaleDateString('es-MX');
        console.log(
          `${chalk.yellow(p.name.padEnd(15))}${chalk.cyan(host.padEnd(30))}${chalk.white(p.config.schema.padEnd(20))}${chalk.gray(date)}`
        );
      }
      console.log(chalk.gray('\nUsa "orasql-gen profile use <nombre>" para activar un perfil.\n'));
    });

  // profile delete <nombre>
  profile
    .command('delete <nombre>')
    .description('Elimina un perfil guardado')
    .action((nombre: string) => {
      const deleted = deleteProfile(nombre.toUpperCase());
      if (!deleted) {
        console.error(chalk.red(`\n✗ Perfil "${nombre.toUpperCase()}" no encontrado.\n`));
        process.exit(1);
      }
      console.log(chalk.green(`\n✓ Perfil "${nombre.toUpperCase()}" eliminado.\n`));
    });
}
