#!/usr/bin/env node
import { Command } from 'commander';
import { registerInspect } from './commands/inspect';
import { registerGen } from './commands/gen';
import { registerSchemas } from './commands/schemas';
import { registerHistory } from './commands/history';
import { registerProfile } from './commands/profile';

const program = new Command();

program
  .name('orasql-gen')
  .description('CLI para generar sentencias SQL automáticamente a partir de tablas Oracle')
  .version('0.1.0');

// Registrar comandos
registerInspect(program);
registerGen(program);
registerSchemas(program);
registerHistory(program);
registerProfile(program);

program.parse(process.argv);
