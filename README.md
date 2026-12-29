# HRAVER

Conciertos y teatro en Ereván, con elección de asiento. **Versión 1:** inicio, buscador, eventos, salas, artistas y mapa de asientos con reserva real de 10 minutos. Aún no hay cuentas, pagos ni entradas.

Los eventos, artistas y salas son **inventados** y están marcados como ejemplo en la base de datos.

## Verlo en tu ordenador

Necesitas [Node.js](https://nodejs.org) 22 o superior. En la carpeta del proyecto:

```
npm install
npm run dev
```

Abre la dirección que aparece. No hace falta ninguna cuenta: usa una base de datos pequeña que se guarda en `.data/`. Para empezar de cero, borra esa carpeta.

## Publicarlo

1. **GitHub.** Crea un repositorio privado llamado `hraver` y sube esta carpeta, sin `node_modules` ni `.data`.
2. **Vercel.** Add New > Project, elige `hraver` y pulsa Deploy sin cambiar nada. La web se abrirá con el aviso «Connect the database». Es lo esperado.
3. **Base de datos.** En el proyecto de Vercel abre Storage, crea una base de Supabase con el plan gratuito, en una región europea, y conéctala a `hraver`. Vercel guarda las claves por ti.
4. **Publicar otra vez.** En Deployments, abre el menú de la última y pulsa Redeploy. En ese momento se crean las tablas y se cargan los ejemplos.

No pegues claves ni contraseñas en un chat ni en el código.

Cada cambio en la rama `main` actualiza la web. Las demás ramas crean una vista previa. Las vistas previas usan la misma base, pero nunca cambian sus tablas; cuando haya ventas reales tendrán una base aparte.

## Variables

| Nombre                                      | Para qué                                                     | ¿Secreta?             |
| ------------------------------------------- | ------------------------------------------------------------ | --------------------- |
| `POSTGRES_URL`                              | Conexión a la base de datos                                  | **Sí**, solo servidor |
| `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` | Avisos en directo de asientos                                | No, son públicas      |
| `SITE_URL`                                  | Tu dominio, cuando lo tengas                                 | No                    |
| `SITE_LIVE`                                 | `true` deja entrar a los buscadores. Solo con eventos reales | No                    |
| `SAMPLE_DATA`                               | `off` empieza sin ejemplos                                   | No                    |

## Cómo se evita vender un asiento dos veces

Hay una sola fila por asiento y fecha (`event_seats`). La función `hold_seats` bloquea las filas pedidas, siempre en el mismo orden, y las reserva todas o ninguna. Una reserva caducada deja de contar en ese mismo segundo, sin esperar a ninguna limpieza. El código está en `supabase/migrations/0001_catalog_and_seats.sql`.

El navegador nunca lee las tablas: tienen Row Level Security activado y ninguna regla de acceso público. Los precios se calculan en el servidor.

El mapa se dibuja en un solo Canvas porque un estadio tiene miles de asientos. La pestaña «Lista» ofrece los mismos asientos con botones, para teclado y lectores de pantalla.

## Órdenes

| Orden                                               | Qué hace                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run typecheck`, `npm run lint`                 | Revisan el código                                                        |
| `npm test`                                          | Pruebas de lógica y de reservas                                          |
| `npm run test:e2e`                                  | Pruebas en navegador (la primera vez: `npx playwright install chromium`) |
| `npm run test:load -- http://localhost:3000 13 600` | 600 compradores contra la fecha 13                                       |
| `npm run db:setup`                                  | Crea las tablas y los ejemplos en la base de `POSTGRES_URL`              |
| `npm run db:remove-sample -- --yes`                 | Borra para siempre todos los datos de ejemplo                            |
| `npm run images:social`                             | Rehace las imágenes para redes sociales                                  |

Con `TEST_DATABASE_URL`, `npm test` añade las pruebas con cientos de compradores. **Borra todo lo que haya en esa base**: usa siempre una vacía.

## Antes de vender de verdad

- Una persona nativa debe revisar los textos en armenio y ruso.
- Vercel exige un plan de pago para uso comercial, y Supabase pausa los proyectos gratuitos sin actividad.
- Los ejemplos ocupan los 32 días siguientes al día en que se cargan. Después dejan de aparecer.
