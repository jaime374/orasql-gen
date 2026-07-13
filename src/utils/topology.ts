import { TableInfo } from '../core/inspector';

/**
 * Ordena un conjunto de tablas respetando dependencias FK.
 * Las tablas sin dependencias van primero; las que referencian a otras van después.
 * Usa el algoritmo de Kahn (BFS topológico).
 */
export function sortByDependencies(tables: TableInfo[]): TableInfo[] {
  const tableMap = new Map<string, TableInfo>();
  for (const t of tables) tableMap.set(t.name, t);

  // Construir grafo: nodo -> tablas de las que depende (via FK)
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>(); // tabla -> tablas que dependen de ella

  for (const t of tables) {
    if (!inDegree.has(t.name)) inDegree.set(t.name, 0);
    if (!dependents.has(t.name)) dependents.set(t.name, []);

    for (const col of t.columns) {
      if (col.isForeignKey && col.referencedTable) {
        const ref = col.referencedTable;
        // Solo consideramos la dependencia si la tabla referenciada está en nuestro conjunto
        if (tableMap.has(ref) && ref !== t.name) {
          inDegree.set(t.name, (inDegree.get(t.name) ?? 0) + 1);
          const deps = dependents.get(ref) ?? [];
          deps.push(t.name);
          dependents.set(ref, deps);
        }
      }
    }
  }

  // Kahn's algorithm
  const queue: string[] = [];
  for (const [name, degree] of inDegree.entries()) {
    if (degree === 0) queue.push(name);
  }

  const sorted: TableInfo[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const tableInfo = tableMap.get(current);
    if (tableInfo) sorted.push(tableInfo);

    for (const dependent of dependents.get(current) ?? []) {
      const newDegree = (inDegree.get(dependent) ?? 1) - 1;
      inDegree.set(dependent, newDegree);
      if (newDegree === 0) queue.push(dependent);
    }
  }

  // Si hay tablas no ordenadas (ciclos), agregarlas al final
  if (sorted.length < tables.length) {
    for (const t of tables) {
      if (!sorted.find((s) => s.name === t.name)) sorted.push(t);
    }
  }

  return sorted;
}
