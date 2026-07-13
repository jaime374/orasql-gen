import oracledb from 'oracledb';
import { OraConfig } from '../utils/config';

export type Connection = oracledb.Connection;

let thickModeInitialized = false;

function enableThickMode(libDir?: string): void {
  if (thickModeInitialized) return;
  try {
    oracledb.initOracleClient(libDir ? { libDir } : undefined);
    thickModeInitialized = true;
  } catch (err: any) {
    throw new Error(
      `No se pudo inicializar Oracle Instant Client.\n` +
      `Verifica que la ruta "instantClientDir" en .orasql sea correcta.\n` +
      `Detalle: ${err.message}`
    );
  }
}

export async function getConnection(config: OraConfig): Promise<Connection> {
  enableThickMode(config.instantClientDir);
  try {
    const connectString = config.serviceName
      ? `(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=${config.host})(PORT=${config.port}))(CONNECT_DATA=(SERVICE_NAME=${config.serviceName})))`
      : `(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=${config.host})(PORT=${config.port}))(CONNECT_DATA=(SID=${config.sid})))`;
    const connection = await oracledb.getConnection({
      user: config.user,
      password: config.password,
      connectString,
    });
    return connection;
  } catch (err: any) {
    if (err.errorNum === 1017) {
      throw new Error('Credenciales incorrectas. Verifica usuario y contraseña en ".orasql".');
    }
    if (err.errorNum === 12541 || err.code === 'ECONNREFUSED') {
      throw new Error(`No se pudo conectar a Oracle en ${config.host}:${config.port}. Verifica que el servicio esté activo.`);
    }
    throw new Error(`Error de conexión: ${err.message}`);
  }
}

export async function closeConnection(connection: Connection): Promise<void> {
  try {
    await connection.close();
  } catch {
    // Ignorar errores al cerrar
  }
}
