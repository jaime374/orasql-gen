import { TableInfo } from '../core/inspector';

export function generateSelect(table: TableInfo, relatedTables: TableInfo[] = []): string {
  const allTables = [table, ...relatedTables];
  const alias = buildAliasMap(allTables);

  const mainAlias = alias.get(table.name)!;

  // Columnas: tabla principal + relacionadas
  const columns: string[] = [];
  for (const t of allTables) {
    const a = alias.get(t.name)!;
    for (const col of t.columns) {
      columns.push(`  ${a}.${col.name}`);
    }
  }

  // JOINs: detectar por FKs
  const joins: string[] = [];
  for (const t of allTables) {
    const a = alias.get(t.name)!;
    for (const col of t.columns) {
      if (col.isForeignKey && col.referencedTable) {
        const refAlias = alias.get(col.referencedTable);
        if (refAlias && col.referencedColumn) {
          joins.push(
            `JOIN ${t.schema}.${col.referencedTable} ${refAlias} ON ${a}.${col.name} = ${refAlias}.${col.referencedColumn}`
          );
        }
      }
    }
  }

  // Quitar JOINs duplicados
  const uniqueJoins = [...new Set(joins)];

  // WHERE por PK de la tabla principal
  const pkCol = table.columns.find((c) => c.isPrimaryKey);
  const whereClause = pkCol
    ? `WHERE ${mainAlias}.${pkCol.name} = /* :${pkCol.name} */`
    : `/* agregar filtros */`;

  let sql = `-- SELECT generado para ${table.schema}.${table.name}\n`;
  sql += `SELECT\n${columns.join(',\n')}\n`;
  sql += `FROM ${table.schema}.${table.name} ${mainAlias}\n`;
  if (uniqueJoins.length > 0) sql += uniqueJoins.join('\n') + '\n';
  sql += `${whereClause};\n`;

  return sql;
}

function buildAliasMap(tables: TableInfo[]): Map<string, string> {
  const map = new Map<string, string>();
  const used = new Set<string>();

  for (const t of tables) {
    // Usar primeras letras del nombre como alias (ej: USUARIO_ROL → UR)
    const parts = t.name.split('_');
    let alias = parts.map((p) => p[0]).join('').toLowerCase();

    // Si el alias ya está en uso, agregar número
    let candidate = alias;
    let i = 2;
    while (used.has(candidate)) {
      candidate = alias + i++;
    }
    map.set(t.name, candidate);
    used.add(candidate);
  }

  return map;
}
