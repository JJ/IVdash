# IVdash
Panel de control para revisiones de proyectos de IV

## Desarrollo

El proyecto usa [Bun](https://bun.sh/) como runtime, gestor de paquetes y
ejecutor de TypeScript. Se necesita Bun 1.1 o posterior.

```sh
bun install
bun run dev
```

Comandos disponibles:

```sh
bun run start      # Ejecuta la aplicación
bun run dev        # Ejecuta la aplicación y recarga al cambiar archivos
bun run test       # Ejecuta los tests
bun run typecheck  # Comprueba los tipos sin generar archivos
bun run build      # Genera la salida compilada en dist/
```

Para listar las solicitudes de revisión pendientes de un objetivo, con el
repositorio `IV-` situado junto a este repositorio. Por defecto una revisión
madura a los cuatro días, y se puede indicar otro plazo como segundo argumento:

```sh
bun run revisiones 3
bun run revisiones 3 7
```

El comando lee `../IV-/proyectos/objetivo-3.md` y muestra los usuarios y URLs
cuyos pull requests tienen una revisión pendiente solicitada a `JJ`. También
consulta la última revisión hecha por `JJ`: las peticiones todavía no maduras
se muestran en tonos grises, más oscuros cuanto más recientes. Se ordenan de
más madura a menos madura. Si se define `GITHUB_TOKEN` o `GH_TOKEN`, se usa
para autenticar las consultas a GitHub. Si no hay ninguna de esas variables,
el comando obtiene el token de la sesión autenticada mediante
`gh auth token`.
Los errores de consulta se muestran en la salida de errores y el comando
termina con código distinto de cero.

El código de aplicación está en `src/` y los tests se mantienen junto al
código que verifican, usando el ejecutor integrado de Bun.
