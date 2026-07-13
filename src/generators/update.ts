import { TableInfo, ColumnInfo } from '../core/inspector';

const DATE_TYPES = new Set(['DATE', 'TIMESTAMP', 'TIMESTAMP WITH TIME ZONE', 'TIMESTAMP WITH LOCAL TIME ZONE']);

export function generateUpdate(table: TableInfo): string {
  const pkCols = table.columns.filter((c) => c.isPrimaryKey);
  const updatableCols = table.columns.filter((c) => !c.isPrimaryKey);

  if (updatableCols.length === 0) {
    return `-- ADVERTENCIA: ${table.name} solo tiene columnas PK, no se puede generar UPDATE.\n`;
  }

  const setClauses = updatableCols
    .map((c) => `  ${c.name} = ${resolveUpdateValue(c)}`)
    .join(',\n');

  const whereClauses =
    pkCols.length > 0
      ? pkCols.map((c) => `${c.name} = /* :${c.name} */`).join('\n  AND ')
      : '/* agregar condicion WHERE */';

  return (
    `-- UPDATE generado para ${table.schema}.${table.name}\n` +
    `UPDATE ${table.schema}.${table.name}\n` +
    `SET\n${setClauses}\n` +
    `WHERE ${whereClauses};\n`
  );
}

function resolveUpdateValue(col: ColumnInfo): string {
  if (col.isForeignKey) {
    return `/* :${col.name} — FK → ${col.referencedTable}.${col.referencedColumn} */`;
  }
  if (col.dataDefault) {
    const def = col.dataDefault.trim().toUpperCase();
    if (def === 'SYSDATE' || def.startsWith('SYSTIMESTAMP')) {
      return `${col.dataDefault.trim()}  -- default`;
    }
  }
  if (DATE_TYPES.has(col.dataType)) {
    return col.nullable ? `NULL  -- o SYSDATE` : `SYSDATE  -- completar`;
  }
  if (col.nullable) return `NULL  -- o ':${col.name}'`;
  return `/* ':${col.name}' */`;
}
