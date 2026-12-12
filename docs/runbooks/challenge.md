# Runbook: Desafío de verano (operación)

Qué hacer cuando el Desafío (sitio `desafio.elancla.uy`, BFF y app Android) necesita una mano. El alta
inicial está en [`provisioning.md`](./provisioning.md) (sección 10) y la rotación general de secretos en
[`secrets-rotation.md`](./secrets-rotation.md). Decisiones: D-61 a D-65.

Qué hay y dónde vive cada secreto:

| Qué | Dónde | Quién lo ve |
|---|---|---|
| Site key `CHALLENGE` (`CHALLENGE_SITE_API_KEY`) | Vercel, proyecto `desafio` (solo servidor) | Nadie más: ni el navegador ni el APK |
| Claves VAPID (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) | Vercel, proyecto `crm` (la API manda los avisos web) | Solo el servidor; la pública se publica por `push-public-key` |
| Client IDs de OAuth de Google (`GOOGLE_OAUTH_CLIENT_IDS`, lista separada por coma: web y Android si difiere) | Vercel, proyecto `crm` (la API valida el `aud` del ID token) | Públicos; sin ellos "Continuar con Google" responde 503 |
| Client ID **web** de Google (`PUBLIC_GOOGLE_WEB_CLIENT_ID`) | Vercel, proyecto `desafio` (público, va al navegador); sin él el botón no aparece | Público |
| Client ID **web** de Google en la app (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`) | Entorno donde se compila el AAB (ver `apps/desafio-app/README.md`) | Público, queda dentro del APK |
| Token del participante | Cookie `HttpOnly` (web) o almacén seguro del teléfono (app) | El propio dispositivo |
| Clave de subida de Play | `~/.android-keys` y `~/.gradle/gradle.properties` de quien publica | Nunca en el repo |

CI revisa que nada de esto llegue a los assets del sitio ni al bundle de la app
(`scripts/ci/assertNoSecretsInBundles`), pero **no reemplaza** el cuidado al pegar valores.

## Configurar el ingreso con Google

En Google Cloud Console (pantalla de consentimiento OAuth ya configurada):

1. Cliente OAuth **web**, con los orígenes `https://desafio.elancla.uy` y `http://localhost:4322`.
2. Cliente OAuth **Android**, con el paquete `uy.elancla.desafio` y las huellas SHA-1 de debug, de la clave
   de subida y de la clave de firma de Play (la ve Play Console → Integridad de la app).
3. Cargar `GOOGLE_OAUTH_CLIENT_IDS` (el web, y el de Android si se usa su `aud`) en el proyecto `crm`,
   `PUBLIC_GOOGLE_WEB_CLIENT_ID` en `desafio` y `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` al compilar la app;
   redeployar ambos proyectos.

Los client IDs no son secretos. Si un cliente se borra o se rota, el ingreso con Google falla con 401
`google_token_invalid` hasta actualizar las variables.

## Rotar la site key del Desafío

Sin corte si se hace en este orden:

1. Crear una key **nueva** de tipo Desafío: CRM → Configuración → Sitio web (*Sitio* = Desafío de
   verano) o `bun run --filter @ancla/api site-key:create -- --name "desafio produccion" --site challenge`.
   Se muestra una sola vez.
2. Cargarla en `CHALLENGE_SITE_API_KEY` del proyecto `desafio` en Vercel (Production) y redeployar.
   Si la variable es *Sensitive*, `vercel env pull` no la baja: guardarla donde se guardan los demás
   secretos del equipo.
3. Verificar: el sitio carga la edición y los días, y desde la app (o `Mi desafío` en la web) marcar una
   lectura funciona. La app no cambia: habla con el sitio, no con la API.
4. Recién entonces **revocar la key vieja** en el mismo panel del CRM (queda en la auditoría).

Si se filtró: revocar primero (el sitio muestra "pronto" y la app "el próximo desafío llega pronto"
hasta el paso 2) y crear la nueva enseguida.

## Rotar las claves VAPID

Las suscripciones web existentes **quedan inválidas** al cambiar el par: cada persona tiene que volver a
activar el recordatorio en `Mi desafío`. Hacerlo solo si la privada se filtró o se perdió.

1. Generar el par: `bunx web-push generate-vapid-keys --json` (no pegar la salida en chats ni commits).
2. Cargar `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` en Vercel (`crm`) y redeployar. `VAPID_SUBJECT` sigue
   siendo `mailto:` + la casilla de contacto.
3. Verificar: en `Mi desafío` activar el recordatorio de nuevo desde un navegador de prueba.

La app Android **no usa VAPID**: sus recordatorios son notificaciones locales (D-64).

## Pausar la edición

CRM → Desafío → Ediciones → **Pausar** en la edición activa. El sitio y la app muestran "pronto" hasta que
se **Reanude**; no se pierde nada (participantes, avance y contenido quedan como están). Los
recordatorios locales que la app ya programó en cada teléfono pueden seguir sonando hasta que la
persona abra la app, porque no hay forma de cancelarlos desde el servidor.

## Borrar los datos de un participante (a pedido)

La persona puede hacerlo sola: `Mi desafío` → **Borrar mis datos** (web y app), o pedirlo por correo
siguiendo `eliminar-cuenta`. Si lo pide por correo:

1. Confirmar que el pedido viene del correo registrado.
2. CRM → Desafío → Participantes → buscar el correo → **Eliminar** (borra todo: correo, progreso,
   dispositivos y suscripciones; queda en la auditoría solo el id, no el correo).
3. Avisarle por correo, dentro de los 5 días hábiles que promete la página de eliminación.

Los participantes anónimos no aparecen en el CRM: no tienen correo. Se purgan solos al terminar la
edición (Ley 18.331).

## Nombre inapropiado en el ranking

El ranking solo muestra el nombre de quien activó **Mostrar mi nombre en el ranking**; el resto aparece
como "Anónimo".

1. Para sacarlo del ranking de inmediato, apagar `show_name_in_ranking` de esa persona. Hoy no hay
   botón en el CRM: es un `UPDATE` sobre `challenge_participants` con el rol `app_migrator` (ver los
   cuidados de producción en `provisioning.md`: revisar antes con un `SELECT` que la fila es la correcta,
   por el `id` que muestra el CRM, y hacerlo en una transacción):

   ```sql
   UPDATE challenge_participants SET show_name_in_ranking = false, display_name = NULL WHERE id = '<id>';
   ```

2. Si reincide o es un caso grave, eliminar al participante (sección anterior).

## Publicar una nueva versión en Play

Requiere JDK 21, el Android SDK y la clave de subida configurada (ver `apps/desafio-app/README.md`).

1. Subir `version` y `android.versionCode` en `apps/desafio-app/app.json` (el `versionCode` siempre
   mayor que el último subido) por una PR a `develop`.
2. Compilar el AAB firmado, desde `apps/desafio-app`:

   ```bash
   bun run prebuild
   cd android && env -u ANDROID_SDK_ROOT JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ./gradlew bundleRelease
   ```

   El AAB queda en `android/app/build/outputs/bundle/release/app-release.aab`. Tarda unos 15 minutos.
3. Play Console → Pruebas → Prueba cerrada (o Producción cuando ya esté habilitada) → Crear versión →
   subir el AAB → notas de la versión en es, en y pt → revisar y publicar.
4. Probar en un teléfono con la versión instalada desde Play. La app habla con producción
   (`https://desafio.elancla.uy`); `EXPO_PUBLIC_DESAFIO_URL` solo se usa en desarrollo.

Las cuentas personales nuevas necesitan una prueba cerrada con al menos 12 testers durante 14 días
seguidos antes de pedir acceso a producción.
