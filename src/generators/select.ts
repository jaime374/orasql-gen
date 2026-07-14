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

  // JOINs: cada tabla relacionada se agrega con JOIN.
  // La condición se determina por la FK que esa tabla tenga hacia alguna tabla del conjunto.
  const joins: string[] = [];
  for (const relTable of relatedTables) {
    const relAlias = alias.get(relTable.name)!;

    // Buscar FK en la tabla relacionada que apunte a alguna tabla del conjunto
    const fkCol = relTable.columns.find(
      (c) => c.isForeignKey && c.referencedTable && alias.has(c.referencedTable)
    );

    if (fkCol && fkCol.referencedTable && fkCol.referencedColumn) {
      const refAlias = alias.get(fkCol.referencedTable)!;
      joins.push(
        `JOIN ${relTable.schema}.${relTable.name} ${relAlias} ON ${relAlias}.${fkCol.name} = ${refAlias}.${fkCol.referencedColumn}`
      );
    } else {
      // Sin FK detectada, agregar JOIN con placeholder
      joins.push(`JOIN ${relTable.schema}.${relTable.name} ${relAlias} ON /* condición de join */`);
    }
  }

  // WHERE por PK de la tabla principal
  const pkCol = table.columns.find((c) => c.isPrimaryKey);
  const whereClause = pkCol
    ? `WHERE ${mainAlias}.${pkCol.name} = /* :${pkCol.name} */`
    : `/* agregar filtros */`;

  let sql = `-- SELECT generado para ${table.schema}.${table.name}\n`;
  sql += `SELECT\n${columns.join(',\n')}\n`;
  sql += `FROM ${table.schema}.${table.name} ${mainAlias}\n`;
  if (joins.length > 0) sql += joins.join('\n') + '\n';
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
