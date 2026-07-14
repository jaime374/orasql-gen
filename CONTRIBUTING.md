# Guía de contribución

¡Gracias por tu interés en contribuir a **orasql-gen**! Cualquier mejora, reporte de bug o nueva funcionalidad es bienvenida.

## Antes de empezar

1. Revisa los [issues abiertos](https://github.com/jaime374/orasql-gen/issues) para ver si ya existe una discusión sobre lo que quieres hacer.
2. Si vas a implementar una funcionalidad nueva, abre primero un issue para discutirla antes de invertir tiempo en código.

## Configuración del entorno de desarrollo

### Requisitos

- Node.js 18+
- Oracle Instant Client 18+ (para pruebas con Thick mode)
- Acceso a una base de datos Oracle 12+ para pruebas de integración

### Instalación

```bash
# Clonar el repositorio
git clone https://github.com/jaime374/orasql-gen.git
cd orasql-gen

# Instalar dependencias
npm install

# Compilar TypeScript
npm run build
```

### Configuración de conexión para pruebas

Crea tu archivo `.orasql` local (nunca lo commits):

```bash
cp .orasql.example .orasql
# Edita .orasql con tus datos de conexión
```

### Comandos útiles durante el desarrollo

```bash
# Compilar y ver errores de TypeScript
npm run build

# Verificar tipos sin compilar
npm run typecheck

# Ejecutar directamente con ts-node (sin compilar)
npm run dev -- inspect MI_TABLA
npm run dev -- gen insert MI_TABLA
```

## Estructura del proyecto

```
src/
├── commands/       # Definición de cada comando CLI
│   ├── gen.ts      # gen insert / update / select / script
│   ├── inspect.ts  # inspect
│   ├── schemas.ts  # schemas
│   ├── history.ts  # history
│   └── profile.ts  # profile
├── core/
│   ├── connection.ts   # Conexión a Oracle (Thick/Thin mode)
│   └── inspector.ts    # Consultas al diccionario de Oracle
├── generators/
│   ├── insert.ts       # Generador de INSERT
│   ├── update.ts       # Generador de UPDATE
│   ├── select.ts       # Generador de SELECT con JOINs
│   └── interactive.ts  # Modo wizard interactivo
└── utils/
    ├── config.ts       # Carga y validación de .orasql
    ├── clipboard.ts    # Soporte de portapapeles
    ├── history.ts      # Historial de queries
    ├── profiles.ts     # Perfiles de conexión
    └── topology.ts     # Ordenamiento topológico por FKs
```

## Cómo contribuir

### Reportar un bug

Abre un issue con:
- Versión de Node.js (`node --version`)
- Versión de Oracle y modo de conexión (SID / Service Name)
- Comando exacto que ejecutaste
- Error completo que recibiste
- Resultado esperado vs resultado actual

### Proponer una nueva funcionalidad

Abre un issue describiendo:
- El problema que resuelve
- Cómo se usaría (ejemplo de comando)
- Si aplica, el SQL que se espera como salida

### Enviar un Pull Request

1. Haz un fork del repositorio
2. Crea una rama con un nombre descriptivo:
   ```bash
   git checkout -b feat/gen-merge
   git checkout -b fix/select-join-alias
   ```
3. Realiza tus cambios siguiendo las convenciones del proyecto
4. Asegúrate de que TypeScript compila sin errores:
   ```bash
   npm run typecheck
   npm run build
   ```
5. Prueba manualmente el comando afectado contra una base de datos Oracle real
6. Haz commit siguiendo el formato [Conventional Commits](https://www.conventionalcommits.org/):
   ```
   feat: agregar soporte para gen merge
   fix: corregir alias duplicados en gen select
   docs: actualizar README con ejemplos de gen merge
   refactor: extraer lógica de ordenamiento a topology.ts
   ```
7. Abre el Pull Request con una descripción clara de los cambios

## Convenciones de código

- **TypeScript estricto**: el proyecto usa `"strict": true`, no usar `any` innecesariamente
- **Mensajes de error en español**: los mensajes que ve el usuario van en español
- **Comentarios en código**: en español también
- **Nombres de funciones/variables**: en inglés (camelCase)
- **Nombres de comandos CLI**: en español (ej. `--related`, `--schema`)
- Todo SQL generado debe ser compatible con **Oracle 12+**

## Licencia

Al contribuir aceptas que tu código será publicado bajo la licencia [MIT](LICENSE).
