# orasql-gen

CLI para generar sentencias SQL automáticamente a partir de tablas Oracle 12+.

Elimina el trabajo manual de escribir INSERTs, UPDATEs y SELECTs consultando la estructura de tus tablas directamente desde la base de datos.

## Inicio rápido

> Tutorial paso a paso para empezar a usar `orasql-gen` en menos de 5 minutos.

### Paso 1 — Instalar

```bash
npm install -g orasql-gen
```

### Paso 2 — Instalar Oracle Instant Client (requerido para Oracle 12)

Descarga el paquete **Basic** desde la página oficial de Oracle según tu sistema operativo:

- **macOS Intel**: https://www.oracle.com/database/technologies/instant-client/macos-intel-x86-downloads.html
- **macOS Apple Silicon**: https://www.oracle.com/database/technologies/instant-client/macos-arm-mvme-downloads.html
- **Linux x64**: https://www.oracle.com/database/technologies/instant-client/linux-x86-64-downloads.html
- **Windows**: https://www.oracle.com/database/technologies/instant-client/winx64-64-downloads.html

Descomprímelo en una ruta fija, por ejemplo `/usr/local/lib/oracle/instantclient_19_8`.

> En macOS es necesario remover la cuarentena y re-firmar las librerías:
> ```bash
> sudo xattr -r -d com.apple.quarantine /usr/local/lib/oracle/instantclient_18_1/
> sudo find /usr/local/lib/oracle/instantclient_18_1/ -name "*.dylib" -exec codesign --force --sign - {} \;
> ```

### Paso 3 — Crear el archivo de configuración

En el directorio de tu proyecto, crea un archivo `.orasql` con tus datos de conexión:

```json
{
  "host": "192.168.1.100",
  "port": 1521,
  "serviceName": "MISERVICIO",
  "user": "mi_usuario",
  "password": "mi_password",
  "schema": "MI_SCHEMA",
  "instantClientDir": "/usr/local/lib/oracle/instantclient_18_1"
}
```

> Usa `"sid"` en lugar de `"serviceName"` si tu base de datos usa SID en vez de nombre de servicio.

### Paso 4 — Verificar la conexión

Si no sabes cuál es tu schema, el siguiente comando lista todos los schemas accesibles con tu usuario:

```bash
orasql-gen schemas
```

Busca en qué schema está una tabla específica:

```bash
orasql-gen schemas --tabla CLIENTES
# Tabla "CLIENTES" encontrada en:
#   APP_SCHEMA  (filas aprox: 5000)
```

Actualiza `"schema"` en tu `.orasql` con el valor encontrado.

### Paso 5 — Inspeccionar una tabla

```bash
orasql-gen inspect CLIENTES
```

Verás la estructura completa: columnas, tipos, si es nullable, PKs, FKs y secuencias detectadas automáticamente:

```
Tabla: APP_SCHEMA.CLIENTES
────────────────────────────────────────────────────────────────────────────
Columna                       Tipo            Null  Flags
────────────────────────────────────────────────────────────────────────────
ID_CLIENTE                    NUMBER(10)      NO    [PK] [SEQ:SEQ_CLIENTES]
NOMBRE                        VARCHAR2(100)   NO
EMAIL                         VARCHAR2(200)   YES
FECHA_ALTA                    DATE            NO    [DEFAULT:SYSDATE]
ACTIVO                        NUMBER(1)       NO    [DEFAULT:1]
────────────────────────────────────────────────────────────────────────────
Total: 5 columnas
```

### Paso 6 — Generar tu primer INSERT

```bash
orasql-gen gen insert CLIENTES
```

Resultado:

```sql
-- INSERT generado para APP_SCHEMA.CLIENTES
INSERT INTO APP_SCHEMA.CLIENTES (
  ID_CLIENTE,
  NOMBRE,
  EMAIL,
  FECHA_ALTA,
  ACTIVO
) VALUES (
  SEQ_CLIENTES.NEXTVAL,  -- PK
  /* ':NOMBRE' (VARCHAR2 max 100) */,
  NULL,
  SYSDATE  -- default,
  1  -- default
);
```

El resultado incluye:
- `SEQ_CLIENTES.NEXTVAL` detectado automáticamente para la PK
- `SYSDATE` y valores por defecto del schema aplicados
- Placeholders claros para cada campo requerido
- `NULL` en campos opcionales

### Paso 7 — Generar INSERTs con tablas relacionadas

Cuando necesitas insertar en múltiples tablas relacionadas, usa `--related`. El CLI detecta las FKs y ordena los INSERTs automáticamente:

```bash
orasql-gen gen insert CLIENTES --related PEDIDOS
```

Salida:

```sql
-- INSERT generado para APP_SCHEMA.CLIENTES
INSERT INTO APP_SCHEMA.CLIENTES (
  ID_CLIENTE,
  NOMBRE,
  EMAIL,
  FECHA_ALTA,
  ACTIVO
) VALUES (
  SEQ_CLIENTES.NEXTVAL,  -- PK
  /* ':NOMBRE' (VARCHAR2 max 100) */,
  NULL,
  SYSDATE  -- default,
  1  -- default
);

-- INSERT generado para APP_SCHEMA.PEDIDOS
INSERT INTO APP_SCHEMA.PEDIDOS (
  ID_PEDIDO,
  ID_CLIENTE,
  FECHA_PEDIDO,
  TOTAL
) VALUES (
  SEQ_PEDIDOS.NEXTVAL,  -- PK
  /* :ID_CLIENTE — FK → CLIENTES.ID_CLIENTE */,
  SYSDATE  -- default,
  /* :TOTAL (NUMBER) */
);

-- Tablas en orden de inserción: CLIENTES → PEDIDOS
```

### Paso 8 — Copiar al portapapeles y pegar en tu cliente SQL

```bash
orasql-gen gen insert CLIENTES --related PEDIDOS --clipboard
# ✓ SQL copiado al portapapeles.
```

Pega directamente en SQL Developer, DBeaver, Toad o cualquier cliente SQL y reemplaza los placeholders.

### Flujo de trabajo completo

```bash
# 1. Ver la estructura de las tablas involucradas
orasql-gen inspect CLIENTES
orasql-gen inspect PEDIDOS

# 2. Generar el script completo (SELECT + INSERT + UPDATE)
orasql-gen gen script CLIENTES --related PEDIDOS --clipboard

# 3. Pegar en tu cliente SQL y completar los valores

# 4. Si necesitas repetirlo, recuperarlo del historial
orasql-gen history
orasql-gen history --clipboard 3
```

### Trabajar con múltiples ambientes (DEV / QA / PROD)

```bash
# Guardar configuración actual como perfil DEV
orasql-gen profile save DEV

# Configurar conexión a QA en .orasql y guardarla
orasql-gen profile save QA

# Cambiar entre ambientes en segundos
orasql-gen profile use QA
orasql-gen gen insert CLIENTES --clipboard

orasql-gen profile use DEV
```

---

## Instalación

```bash
npm install -g orasql-gen
```

## Configuración

Copia el archivo de ejemplo y completa tus datos de conexión:

```bash
cp .orasql.example .orasql
```

```json
{
  "host": "tu_host",
  "port": 1521,
  "serviceName": "tu_servicio",
  "user": "tu_usuario",
  "password": "tu_password",
  "schema": "TU_SCHEMA",
  "instantClientDir": "/ruta/a/instantclient"
}
```

> El archivo `.orasql` está en `.gitignore` — tus credenciales nunca se suben al repositorio.

## Comandos

### Inspeccionar estructura de una tabla
```bash
orasql-gen inspect CLIENTES
```

### Generar INSERT
```bash
# Template con placeholders
orasql-gen gen insert CLIENTES

# Con tablas relacionadas (ordenadas por FK automáticamente)
orasql-gen gen insert CLIENTES --related PEDIDOS
orasql-gen gen insert CLIENTES --related PEDIDOS,DETALLE_PEDIDO

# Modo interactivo (te pide el valor de cada campo)
orasql-gen gen insert CLIENTES --interactive

# Guardar en archivo
orasql-gen gen insert CLIENTES --output nuevo_cliente.sql

# Copiar directamente al portapapeles
orasql-gen gen insert CLIENTES --clipboard
orasql-gen gen insert CLIENTES --related PEDIDOS --clipboard
```

### Generar UPDATE
```bash
orasql-gen gen update CLIENTES
orasql-gen gen update CLIENTES --output actualizar_cliente.sql
orasql-gen gen update CLIENTES --clipboard
```

### Generar SELECT con JOINs automáticos
```bash
orasql-gen gen select CLIENTES --related PEDIDOS
orasql-gen gen select CLIENTES --related PEDIDOS --clipboard
orasql-gen gen select CLIENTES --related PEDIDOS --output consulta.sql
```

### Script completo (SELECT + INSERT + UPDATE)
```bash
orasql-gen gen script CLIENTES
orasql-gen gen script CLIENTES --related PEDIDOS
orasql-gen gen script CLIENTES --related PEDIDOS --output script.sql
orasql-gen gen script CLIENTES --related PEDIDOS --clipboard
```

> **Tip:** La opción `--clipboard` está disponible en todos los comandos de generación (`insert`, `update`, `select`, `script`) y copia el SQL directamente al portapapeles, listo para pegar en tu cliente SQL.

### Descubrir schemas y tablas
```bash
orasql-gen schemas
orasql-gen schemas --tabla CLIENTES
```

### Historial de queries generados
```bash
orasql-gen history
orasql-gen history --last 20
orasql-gen history --get 5
orasql-gen history --clipboard 5
orasql-gen history --clear
```

### Perfiles de conexión (DEV / QA / PROD)
```bash
orasql-gen profile save DEV
orasql-gen profile save PROD
orasql-gen profile list
orasql-gen profile use PROD
orasql-gen profile delete DEV
```

## Requisitos

- Node.js 18+
- Oracle Instant Client 18+ (para Thick mode con Oracle 12)
- Acceso a una base de datos Oracle 12+

## Licencia

MIT
