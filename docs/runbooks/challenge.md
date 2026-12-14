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
| Clave de OpenAI (`OPENAI_API_KEY`) y modelo (`OPENAI_QUESTION_MODEL`, por defecto `gpt-6-luna`) | Vercel, proyecto `crm` (solo servidor; la API genera las preguntas) | Solo el servidor: nunca el sitio, la app ni el navegador del CRM |
| Token del participante | Cookie `HttpOnly` (web) o almacén seguro del teléfono (app) | El propio dispositivo |
| Clave de subida de Play | `~/.android-keys` y `~/.gradle/gradle.properties` de quien publica | Nunca en el repo |

CI revisa que nada de esto llegue a los assets del sitio ni al bundle de la app
(`scripts/ci/assertNoSecretsInBundles`), pero **no reemplaza** el cuidado al pegar valores.

## Configurar el ingreso con Google

En Google Cloud Console (pantalla de consentimiento OAuth ya configurada):

1. Cliente OAuth **web**, con los orígenes `https://desafio.elancla.uy` y `http://localhost:4322`.
2. Un cliente OAuth **Android** por cada huella SHA-1, todos con el paquete `uy.elancla.desafio` y **en el
   mismo proyecto que el cliente web**: debug, clave de subida y las **tres** de la firma de Play (la
   clásica y las dos de la firma híbrida; Android 17+ presenta la poscuántica). La lista está en
   `apps/desafio-app/README.md`. Play Console solo muestra la clásica.
3. Cargar `GOOGLE_OAUTH_CLIENT_IDS` (el web, y el de Android si se usa su `aud`) en el proyecto `crm`,
   `PUBLIC_GOOGLE_WEB_CLIENT_ID` en `desafio` y `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` al compilar la app;
   redeployar ambos proyectos.

Los client IDs no son secretos. Si un cliente se borra o se rota, el ingreso con Google falla con 401
`google_token_invalid` hasta actualizar las variables.

Diagnóstico rápido:

| Síntoma | Causa |
|---|---|
| La app muestra "Google todavía no reconoce esta versión de la app (Código 10)" | Falta el cliente Android de esa huella, o está en otro proyecto que el cliente web |
| `POST /api/challenge/google` responde 503 `google_unavailable` | Falta `GOOGLE_OAUTH_CLIENT_IDS` en el proyecto `crm` (o no se redeployó) |
| Responde 401 `google_token_invalid` con un token real | El cliente web compilado en la app no está en `GOOGLE_OAUTH_CLIENT_IDS` |
| Falla solo para algunas cuentas | La pantalla de consentimiento está en "Prueba" y la cuenta no es usuario de prueba |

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

## Preguntas con IA (plan 1.14)

Los cuestionarios se arman con un **banco de preguntas por día**: la IA escribe 25 por nivel (3 niveles) a
partir del pasaje bíblico (Reina-Valera 1909) y del devocional del día, la pastoral las revisa y a cada
participante le toca un cuestionario de 5 del banco aprobado, según su nivel. Cuando se sirve un cuestionario
**no se llama a la IA**: no hay costo ni latencia por participante.

### Cargar la clave de OpenAI

1. Crear una API key en el panel de OpenAI (proyecto propio de la iglesia, con un tope de gasto mensual).
2. Cargarla en Vercel, proyecto `crm`, entorno Production, como **Sensitive**:

   ```bash
   vercel env add OPENAI_API_KEY production      # pega la clave cuando la pida; no va en el historial
   vercel env add OPENAI_QUESTION_MODEL production   # opcional: gpt-6-luna es el valor por defecto
   ```

   `QUESTION_GENERATOR` queda en su valor por defecto (`openai`); `fake` es solo para tests, CI y e2e.
3. Redeployar `crm` (las variables se leen al arrancar).
4. Verificar: CRM → Desafío → Contenido → un día con texto y pasaje → pestaña **Preguntas** → **Generar con IA**.
   Sin clave, el CRM dice "falta la clave de OpenAI" (`question_generator_not_configured`) y todo lo demás
   sigue andando.

Es una variable **solo de servidor**: no lleva `PUBLIC_` ni `EXPO_PUBLIC_`, y CI revisa que `OPENAI_API_KEY` no
aparezca en los assets del sitio ni en el bundle de la app (`scripts/ci/assertNoSecretsInBundles`). Rotarla es
crear una nueva en OpenAI, cargarla, redeployar y revocar la vieja (ver `secrets-rotation.md`).

### Costos

Precios de `gpt-6-luna` (consultados el 2026-12-12): US$ 0,10 por millón de tokens de entrada y US$ 0,50 por
millón de salida. Estimación del plan para la edición de 31 días, unos 930 mil tokens más un 30 % de
regeneraciones:

| Modelo | Normal | Con lotes (mitad de precio) |
|---|---|---|
| `gpt-6-luna` (el de la app) | ~US$ 0,52 | ~US$ 0,26 |
| `gpt-6.2-sol` | ~US$ 10,50 | ~US$ 5,30 |
| `gpt-6.2-astra` | ~US$ 42 | ~US$ 21 |
| `claude-opus-5-5` (otro proveedor, no implementado) | ~US$ 21 | ~US$ 10,50 |

**Medir el costo real.** Cada pedido de un lote devuelve cuántos tokens usó. Cuando el lote se recibe, la API
suma esos tokens y los guarda en la auditoría: CRM → Configuración → Auditoría → acción "Preguntas de la edición
recibidas" (`challengeQuestion.batchCollected`); al abrir la fila, "Después" trae
`{ requests, created, inputTokens, outputTokens }`. El costo del lote es:

```text
costo (US$) = (inputTokens × 0,10 + outputTokens × 0,50) / 1.000.000 × 0,5   # el 0,5 es el descuento de lotes
```

Si el modelo cambia, usar sus precios (el panel de OpenAI → Usage muestra lo cobrado, y sirve para cruzar el
cálculo). Los tokens de "Generar con IA" de un solo día (llamada directa, a precio normal) **no se guardan**:
se ven solo en el panel de OpenAI.

### Generar la edición

1. Cargar y publicar los devocionales del mes, cada uno con su texto y su pasaje (sin ellos el día se saltea).
2. CRM → Desafío → Ediciones → la edición → pestaña **Preguntas** → **Generar preguntas de la edición**. Se manda
   **un lote** (API de lotes de OpenAI, mitad de precio, **hasta 24 horas**) con un pedido por día y nivel que
   todavía no tiene su banco completo. La lista dice qué días se saltearon y por qué (sin texto, sin texto
   bíblico, ya completo, ya en camino).
3. **Actualizar** guarda lo que ya llegó como preguntas "por revisar". Además un cron diario (`0 7 * * *` UTC, es
   decir 04:00 en Montevideo; `/api/internal/challenge/questions/collect`) hace lo mismo solo, así que no hace
   falta quedarse mirando. Un lote que sigue corriendo no se toca; uno que no se puede leer en ese momento se
   reintenta.

### Revisar y aprobar

CRM → Desafío → Contenido → el día → pestaña **Preguntas**, un nivel por vez:

- **Aprobar**, **Descartar** y **Editar** (panel lateral) por pregunta, o **Aprobar todas** las del nivel.
  A los participantes solo les llegan las **aprobadas**. Editar no cambia el estado.
- **Mínimo: 17 aprobadas por nivel** (el contador marca en rojo y avisa por debajo de 17); el objetivo es **20**
  ("Aprobadas: 12 de 20"). Con 17 dos personas del mismo nivel comparten en promedio 1,5 de 5 preguntas (30 %);
  con 20, 1,25 (25 %).
- Qué mirar al revisar: una sola respuesta correcta e inequívoca; que se responda con el pasaje o el devocional
  y nada de afuera; que la explicación cite un versículo de ese pasaje; que apunte al **sentido** (la RV1909 difiere
  un poco de la RVR1960, que es la que lee la gente). Las preguntas que el autor ya había escrito pasan al banco
  como aprobadas del nivel 1.

### Regenerar un día

Si el devocional cambia o un nivel se queda corto, abrir el día → **Generar con IA**: completa hasta 25 por nivel
(las descartadas liberan lugar; las por revisar y las aprobadas cuentan). Cambiar el texto de un día **no**
regenera nada solo, y no hay "descartar todas": para reemplazar un nivel completo hay que descartar sus
preguntas una por una. Las preguntas ya servidas a participantes siguen siendo las del intento (están congeladas).

### Qué significa la repetición

En la pestaña **Preguntas** de cada día, junto al contador de aprobadas, el CRM muestra la **repetición real** por
nivel: de los cuestionarios que se sirvieron ese día en ese nivel, qué parte de su contenido comparten en
promedio dos personas (sobre todos los pares). La meta es **menos de 30 %**. Si pasa, el nivel se marca en rojo con
un aviso: conviene generar más preguntas de ese nivel con **Generar con IA** y aprobarlas. "Sin datos todavía"
quiere decir que hay menos de dos intentos en ese nivel. El reparto es por menos servidas primero (desempate al
azar), así que la repetición solo sube cuando el nivel concentra mucha gente con pocas preguntas.

En el **Resumen** del desafío:

- **Preguntas con más errores**: las aprobadas que se sirvieron al menos 10 veces, de más a menos falladas. Sirven para
  calibrar: un nivel donde casi todo se falla es demasiado difícil; uno que casi nadie falla, demasiado fácil.
- **Intentos marcados**: cuestionarios que el servidor encontró raros (contestado en menos de 15 segundos, casi todo el
  tiempo usado sin ninguna salida, o enviado pasado el límite). Es solo para mirar con atención, no una prueba de
  trampa. Se ve con el permiso de participantes y cada lectura queda auditada.
- **Ranking**: suma las columnas **Salidas** (veces que salió del cuestionario) y **Penalización** (puntos que le
  descontaron, 7,5 por salida).

### La Reina-Valera 1909

El texto del pasaje sale de la tabla `bible_verses`, cargada una vez con
`bun run --filter @ancla/api import:bible` desde la raíz (lee el `.env` de la raíz, así que para producción hay
que apuntarlo a esa base con un rol que pueda escribir `bible_verses`, con los cuidados de `provisioning.md`; es
idempotente y `--dry-run` solo cuenta). Fuente:
`SpaRV.json` de <https://github.com/scrollmapper/bible_databases> (licencia MIT del repositorio; la traducción
es de dominio público). Detalles y verificaciones del dataset en
`apps/api/src/scripts/importBibleRv1909/README.md`. Si un día dice "el texto bíblico del pasaje no está cargado",
falta importar la tabla o el pasaje usa un libro o versículo que el dataset no tiene.

### Prueba real antes de habilitar en producción

Nadie ha llamado todavía a OpenAI con la clave real (los tests y el e2e usan el generador falso). Antes de
cargar la clave en producción:

1. Con una clave de prueba en el `.env` local (y `QUESTION_GENERATOR=openai`), correr la API y el CRM, crear una
   edición de prueba con **un** día de Efesios (por ejemplo Efesios 1:3-14, con su devocional).
2. **Generar con IA** en ese día: ver que llegan 25 por nivel y que las que se descartan por duplicadas, fuera
   del pasaje o inválidas son pocas (el aviso lo dice).
3. Leer las 75: ¿una sola correcta?, ¿distractores verosímiles?, ¿nivel 1 literal, 2 comprensión y 3 aplicación?,
   ¿explicación con versículo? Si la calidad no alcanza, probar `OPENAI_QUESTION_MODEL=gpt-6.2-sol` antes de seguir.
4. Medir el costo: mirar en el panel de OpenAI → Usage lo que costó esa llamada (la de un día no queda en la
   auditoría) y multiplicar por 31 días ×1,3; comparar con la tabla de arriba. Después correr **un** lote
   ("Generar preguntas de la edición") con unos pocos días y calcular su costo con los tokens de la auditoría.
5. Recién ahí cargar `OPENAI_API_KEY` en Vercel (`crm`), generar la edición real y revisar el mes entero con
   tiempo antes de que empiece.

### Compatibilidad con la app 0.2.2 y su retiro

La app publicada hasta ahora (0.2.2, `versionCode` 5) corrige el cuestionario en el teléfono, así que pide el
devocional **sin** `?grading=server` y la API todavía le manda `quiz` con `correctIndex`. El sitio y la app 0.3.0
(`versionCode` 6) piden `?grading=server` y no reciben respuestas. Para cerrar el agujero del todo:

1. Publicar la 0.3.0 en Play (sección "Publicar una nueva versión en Play") y esperar a que la mayoría actualice.
2. Retirar la 0.2.2 de Play (o dejarla sin acceso al desafío).
3. En `apps/api`, hacer que `getPublicDevotional` oculte siempre el cuestionario (hoy lo hace solo con
   `?grading=server`; `hideQuiz` pasa a ser incondicional) y borrar el parámetro de `publicDevotionalQuery`. Los
   días respondidos con la 0.2.2 siguen valiendo para los puntos (`quizAnswers`).

### Límites del juego limpio

- **Web**: se cuenta una salida cuando la pestaña queda oculta (`visibilitychange`) o la ventana pierde el foco
  (`blur`); cambios de menos de 1 segundo no cuentan y una misma ausencia cuenta una vez. En iPhone se usa la
  web (no hay app nativa, D-65).
- **Android**: solo cuenta pasar a segundo plano (`AppState` en `background`); la persiana de notificaciones o
  una llamada (`inactive`) no. Mientras el cuestionario está abierto la pantalla no se puede capturar (`FLAG_SECURE`).
- **Cada salida cuesta 7,5 puntos** y el cuestionario nunca baja de 0. Hay **un intento por día**, de **10 minutos**;
  pasado el tiempo se corrige con lo que haya. Volver a un intento abierto más tarde cuenta una salida.
- **Honestidad del límite**: con un cliente modificado alguien puede no reportar sus salidas. Por eso el servidor
  marca los intentos raros (ver "Intentos marcados"). Para un desafío de iglesia alcanza; si hace falta más, el
  paso siguiente sería mirar esos intentos antes de entregar premios.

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
