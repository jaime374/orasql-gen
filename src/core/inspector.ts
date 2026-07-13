import { Connection } from './connection';

export interface ColumnInfo {
  name: string;
  dataType: string;
  nullable: boolean;
  dataDefault: string | null;
  dataLength: number | null;
  dataPrecision: number | null;
  dataScale: number | null;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  referencedTable: string | null;
  referencedColumn: string | null;
  sequence: string | null;
}

export interface TableInfo {
  name: string;
  schema: string;
  columns: ColumnInfo[];
}

export async function inspectTable(
  connection: Connection,
  tableName: string,
  schema: string
): Promise<TableInfo> {
  const upperTable = tableName.toUpperCase();
  const upperSchema = schema.toUpperCase();

  // 1. Obtener columnas de la tabla
  const colResult = await connection.execute<any[]>(
    `SELECT
       col.COLUMN_NAME,
       col.DATA_TYPE,
       col.NULLABLE,
       col.DATA_DEFAULT,
       col.DATA_LENGTH,
       col.DATA_PRECISION,
       col.DATA_SCALE,
       col.COLUMN_ID
     FROM ALL_TAB_COLUMNS col
     WHERE col.OWNER = :schema
       AND col.TABLE_NAME = :tbl
     ORDER BY col.COLUMN_ID`,
    { schema: upperSchema, tbl: upperTable },
    { outFormat: oracledb.OUT_FORMAT_OBJECT }
  );

  if (!colResult.rows || colResult.rows.length === 0) {
    throw new Error(`Tabla "${upperTable}" no encontrada en el schema "${upperSchema}".`);
  }

  // 2. Obtener Primary Keys
  const pkResult = await connection.execute<any[]>(
    `SELECT col.COLUMN_NAME
     FROM ALL_CONSTRAINTS con
     JOIN ALL_CONS_COLUMNS col ON con.CONSTRAINT_NAME = col.CONSTRAINT_NAME
       AND con.OWNER = col.OWNER
     WHERE con.OWNER = :schema
       AND con.TABLE_NAME = :tbl
       AND con.CONSTRAINT_TYPE = 'P'`,
    { schema: upperSchema, tbl: upperTable },
    { outFormat: oracledb.OUT_FORMAT_OBJECT }
  );

  const primaryKeys = new Set((pkResult.rows || []).map((r: any) => r.COLUMN_NAME));

  // 3. Obtener Foreign Keys
  const fkResult = await connection.execute<any[]>(
    `SELECT
       col.COLUMN_NAME,
       rcon.TABLE_NAME AS REF_TABLE,
       rcol.COLUMN_NAME AS REF_COLUMN
     FROM ALL_CONSTRAINTS con
     JOIN ALL_CONS_COLUMNS col ON con.CONSTRAINT_NAME = col.CONSTRAINT_NAME
       AND con.OWNER = col.OWNER
     JOIN ALL_CONSTRAINTS rcon ON con.R_CONSTRAINT_NAME = rcon.CONSTRAINT_NAME
       AND con.R_OWNER = rcon.OWNER
     JOIN ALL_CONS_COLUMNS rcol ON rcon.CONSTRAINT_NAME = rcol.CONSTRAINT_NAME
       AND rcon.OWNER = rcol.OWNER
     WHERE con.OWNER = :schema
       AND con.TABLE_NAME = :tbl
       AND con.CONSTRAINT_TYPE = 'R'`,
    { schema: upperSchema, tbl: upperTable },
    { outFormat: oracledb.OUT_FORMAT_OBJECT }
  );

  const foreignKeys = new Map<string, { table: string; column: string }>();
  for (const fk of (fkResult.rows || []) as any[]) {
    foreignKeys.set(fk.COLUMN_NAME, {
      table: fk.REF_TABLE,
      column: fk.REF_COLUMN,
    });
  }

  // 4. Buscar secuencias relacionadas (por convención SEQ_TABLENAME o SEQ_TABLENAME_COLUMNNAME)
  const seqResult = await connection.execute<any[]>(
    `SELECT SEQUENCE_NAME
     FROM ALL_SEQUENCES
     WHERE SEQUENCE_OWNER = :schema
       AND (SEQUENCE_NAME LIKE :seq1 OR SEQUENCE_NAME LIKE :seq2)`,
    {
      schema: upperSchema,
      seq1: `SEQ_${upperTable}%`,
      seq2: `%${upperTable}%SEQ%`,
    },
    { outFormat: oracledb.OUT_FORMAT_OBJECT }
  );

  const sequences = (seqResult.rows || []).map((r: any) => r.SEQUENCE_NAME as string);

  // 5. Mapear columnas
  const columns: ColumnInfo[] = (colResult.rows as any[]).map((row: any) => {
    const colName: string = row.COLUMN_NAME;
    const fkRef = foreignKeys.get(colName);
    const sequence = findSequenceForColumn(sequences, upperTable, colName);

    return {
      name: colName,
      dataType: row.DATA_TYPE,
      nullable: row.NULLABLE === 'Y',
      dataDefault: row.DATA_DEFAULT ? String(row.DATA_DEFAULT).trim() : null,
      dataLength: row.DATA_LENGTH,
      dataPrecision: row.DATA_PRECISION,
      dataScale: row.DATA_SCALE,
      isPrimaryKey: primaryKeys.has(colName),
      isForeignKey: !!fkRef,
      referencedTable: fkRef?.table ?? null,
      referencedColumn: fkRef?.column ?? null,
      sequence,
    };
  });

  return { name: upperTable, schema: upperSchema, columns };
}

function findSequenceForColumn(
  sequences: string[],
  tableName: string,
  columnName: string
): string | null {
  // Prioridad: SEQ_TABLENAME_COLUMNNAME > SEQ_TABLENAME
  const exactMatch = sequences.find(
    (s) => s === `SEQ_${tableName}_${columnName}` || s === `SEQ_${columnName}`
  );
  if (exactMatch) return exactMatch;

  const tableMatch = sequences.find((s) => s.startsWith(`SEQ_${tableName}`));
  return tableMatch ?? null;
}

// Necesitamos importar oracledb para OUT_FORMAT_OBJECT
import oracledb from 'oracledb';
