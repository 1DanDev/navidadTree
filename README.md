# Árbol Navideño · proyecto Danidad (by Richi)

Arma tu pino de Navidad en 3D, compártelo en tus historias de Instagram y recibe regalos
(frase, mensaje, foto, dibujo o nota de voz) que solo tú, el dueño del árbol, puedes abrir. Antes se llamaba TreePass.

## Desarrollo

```bash
cp .env.example .env.local   # URL y clave publicable de Supabase, enlace de Buy Me a Coffee
npm install
npm run dev
```

## Cómo está hecho

- **Página:** Vite + React + TypeScript, 3D con Three.js / React Three Fiber.
- **Modelo:** `public/models/pino.glb` (optimizado con meshopt + WebP, 390 KB). El color del pino y
  del tronco se cambia con un shader sobre la textura original; esferas, luces, base y punta se generan por código.
- **Datos:** Supabase. Las tablas no se leen directo: todo pasa por funciones SQL (`supabase/migrations`).
  El contenido de los regalos solo se entrega al dueño, que se identifica con una clave secreta guardada en su celular
  (y en su "enlace de dueño"). La función `supabase/functions/owner-gifts` firma los enlaces temporales de fotos y audios.
- **Límites:** 500 KB por archivo, 50 regalos por árbol, 3 por persona por árbol, y al llegar a 900 MB de archivos
  solo se aceptan mensajes. Se ajustan en la tabla `settings`.
- **Publicación:** Vercel (`vercel.json` redirige las rutas a la página).
