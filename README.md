# orasql-gen

CLI para generar sentencias SQL automáticamente a partir de tablas Oracle 12+.

Elimina el trabajo manual de escribir INSERTs, UPDATEs y SELECTs consultando la estructura de tus tablas directamente desde la base de datos.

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
orasql-gen inspect USUARIO
```

### Generar INSERT
```bash
# Template con placeholders
orasql-gen gen insert USUARIO

# Con tablas relacionadas (ordenadas por FK automáticamente)
orasql-gen gen insert USUARIO --related USUARIOROL
orasql-gen gen insert USUARIO --related USUARIOROL,OTRATABLA

# Modo interactivo (te pide el valor de cada campo)
orasql-gen gen insert USUARIO --interactive

# Guardar en archivo
orasql-gen gen insert USUARIO --output nuevo_usuario.sql

# Copiar directamente al portapapeles
orasql-gen gen insert USUARIO --clipboard
orasql-gen gen insert USUARIO --related USUARIOROL --clipboard
```

### Generar UPDATE
```bash
orasql-gen gen update USUARIO
orasql-gen gen update USUARIO --output actualizar_usuario.sql
orasql-gen gen update USUARIO --clipboard
```

### Generar SELECT con JOINs automáticos
```bash
orasql-gen gen select USUARIO --related USUARIOROL
orasql-gen gen select USUARIO --related USUARIOROL --clipboard
orasql-gen gen select USUARIO --related USUARIOROL --output consulta.sql
```

### Script completo (SELECT + INSERT + UPDATE)
```bash
orasql-gen gen script USUARIO
orasql-gen gen script USUARIO --related USUARIOROL
orasql-gen gen script USUARIO --related USUARIOROL --output script.sql
orasql-gen gen script USUARIO --related USUARIOROL --clipboard
```

> **Tip:** La opción `--clipboard` está disponible en todos los comandos de generación (`insert`, `update`, `select`, `script`) y copia el SQL directamente al portapapeles, listo para pegar en tu cliente SQL.

### Descubrir schemas y tablas
```bash
orasql-gen schemas
orasql-gen schemas --tabla USUARIO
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
