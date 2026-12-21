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

El código de aplicación está en `src/` y los tests se mantienen junto al
código que verifican, usando el ejecutor integrado de Bun.
