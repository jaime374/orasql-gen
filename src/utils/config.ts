import fs from 'fs';
import path from 'path';

export interface OraConfig {
  host: string;
  port: number;
  sid?: string;
  serviceName?: string;
  user: string;
  password: string;
  schema: string;
  instantClientDir?: string;
}

const CONFIG_FILE = '.orasql';

export function loadConfig(): OraConfig {
  const configPath = path.resolve(process.cwd(), CONFIG_FILE);

  if (!fs.existsSync(configPath)) {
    throw new Error(
      `No se encontró el archivo de configuración "${CONFIG_FILE}".\n` +
      `Copia ".orasql.example" a ".orasql" y completa tus credenciales.`
    );
  }

  try {
    const raw = fs.readFileSync(configPath, 'utf-8');
    const config: OraConfig = JSON.parse(raw);
    validateConfig(config);
    return config;
  } catch (err: any) {
    if (err.message.includes('JSON')) {
      throw new Error(`El archivo "${CONFIG_FILE}" tiene un formato JSON inválido.`);
    }
    throw err;
  }
}

function validateConfig(config: OraConfig): void {
  const required: (keyof OraConfig)[] = ['host', 'port', 'user', 'password', 'schema'];
  // sid o serviceName: al menos uno es requerido
  if (!config.sid && !config.serviceName) {
    throw new Error('Debes especificar "sid" o "serviceName" en el archivo de configuración.');
  }
  // instantClientDir es opcional
  for (const field of required) {
    if (!config[field]) {
      throw new Error(`Falta el campo requerido "${field}" en el archivo de configuración.`);
    }
  }
}
