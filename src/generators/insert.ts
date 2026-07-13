import { TableInfo, ColumnInfo } from '../core/inspector';

const DATE_TYPES = new Set(['DATE', 'TIMESTAMP', 'TIMESTAMP WITH TIME ZONE', 'TIMESTAMP WITH LOCAL TIME ZONE']);
const NUMBER_TYPES = new Set(['NUMBER', 'INTEGER', 'FLOAT', 'BINARY_FLOAT', 'BINARY_DOUBLE']);

export function generateInsert(table: TableInfo): string {
  const columns = table.columns.map((c) => c.name).join(',\n  ');
  const values = table.columns.map((c) => resolveValue(c)).join(',\n  ');

  return (
    `-- INSERT generado para ${table.schema}.${table.name}\n` +
    `INSERT INTO ${table.schema}.${table.name} (\n` +
    `  ${columns}\n` +
    `) VALUES (\n` +
    `  ${values}\n` +
    `);\n`
  );
}

function resolveValue(col: ColumnInfo): string {
  // PK con secuencia → SEQ.NEXTVAL
  if (col.isPrimaryKey && col.sequence) {
    return `${col.sequence}.NEXTVAL  -- PK`;
  }

  // FK → placeholder con referencia
  if (col.isForeignKey) {
    return `/* :${col.name} — FK → ${col.referencedTable}.${col.referencedColumn} */`;
  }

  // Valor por defecto del schema (ej. SYSDATE, 1, 'ACTIVO')
  if (col.dataDefault) {
    const def = col.dataDefault.trim().toUpperCase();
    // Si el default ya es SYSDATE o similar, usarlo directamente
    if (def === 'SYSDATE' || def.startsWith('SYSTIMESTAMP')) {
      return `${col.dataDefault.trim()}  -- default`;
    }
    // Otros defaults como números o strings
    return `${col.dataDefault.trim()}  -- default`;
  }

  // Columnas de fecha sin default → SYSDATE
  if (DATE_TYPES.has(col.dataType)) {
    return col.nullable ? `NULL  -- fecha opcional` : `SYSDATE  -- completar`;
  }

  // Nullable → NULL
  if (col.nullable) {
    return `NULL`;
  }

  // Número requerido
  if (NUMBER_TYPES.has(col.dataType)) {
    return `/* :${col.name} (${col.dataType}) */`;
  }

  // String requerido → placeholder con tipo y longitud
  const lengthHint = col.dataLength ? `max ${col.dataLength}` : '';
  return `/* ':${col.name}' (${col.dataType}${lengthHint ? ` ${lengthHint}` : ''}) */`;
}
