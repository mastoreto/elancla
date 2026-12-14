# Desafío de verano — app Android

App Expo del Desafío (D-65), id `uy.elancla.desafio`: la app funcional de la
[fase 1.13](../../docs/implementation/phases/1-content/1.13-challenge-participants.md) (WS4), con las
mismas funciones que el sitio `desafio.elancla.uy`: inicio con la edición y sus lecturas, los días
(artículos y cuestionarios sueltos o vinculados), progreso y logros, puntos y ranking semanal, cuenta
con código por email o con Google, recordatorio diario y borrado de datos.

Solo Android: iOS se cubre con la PWA del sitio (D-64). `android/` se genera (CNG) y no se commitea;
todo lo nativo se configura en `app.json` y en `plugins/`.

## Cómo funciona

- Habla **solo** con `desafio.elancla.uy` (D-63), por el BFF del sitio (`/api/challenge/*`). La site
  key nunca va en el APK. La app manda `x-desafio-client: android` y el token del participante en
  `x-participant-token`; lo guarda en el almacén seguro del teléfono (`expo-secure-store`).
- El contenido (edición y días) sale de `GET /api/challenge/content` y `/devotionals/{slug}`. El cuerpo
  del día es un documento de texto enriquecido (JSON de Tiptap): se dibuja nativo, sin WebView.
- Recordatorios (D-64): notificaciones **locales** fechadas, una por día que queda de la edición, a la
  hora elegida (hora del teléfono). No hay servidor, ni Firebase, ni FCM. Marcar leído el día de hoy
  quita la de hoy; fuera del período de la edición no se programa nada.
- Idioma: el del teléfono (es, en, pt), con español por defecto. Los textos están en
  `src/i18n/messages/{es,en,pt}/app.json`.
- Tipografía: sistema en negrita hasta que PP Woodland tenga licencia para la app. El único punto para
  cambiarla es `src/theme/typography.ts` (`displayFont`).
- Lógica pura compartida: se importa de `@ancla/contracts` por ruta profunda (`tsconfig` paths) para no
  cargar zod en el bundle, y los pasajes de `@ancla/content/bibleBooks`.

## Desarrollo

```bash
bun run start            # Metro; abrir con un development build o un emulador
bun run check-types
bun run test
```

Para probar contra el sitio local (`apps/desafio` en el puerto 4322) con el teléfono por USB o en la
misma red:

```bash
cd apps/desafio && bun run dev -- --host          # el sitio, visible en la red
cd apps/desafio-app
EXPO_PUBLIC_DESAFIO_URL=http://<ip-de-la-pc>:4322 bun run android
```

Se necesita una edición activa con días publicados en el CRM local; sin ella la app muestra
"el próximo desafío llega pronto". El build de debug permite tráfico `http`; el release solo `https`.

## Texto bíblico (YouVersion)

La app no llama a YouVersion: lee el texto por el BFF del sitio, `GET /api/bible/{versión}/{libro}/{capítulo}`,
que guarda la App Key del lado del servidor (D-63; addendum de D-66). Con eso:

- el devocional muestra el pasaje completo y habilita "Marcar como leído" cuando se vio su final y pasó
  un tiempo mínimo (D-66); si el texto no carga, el botón funciona como antes;
- la pestaña Biblia lee cualquier capítulo en NBLA (por defecto), NVI o LBLA.

La app no necesita variables de YouVersion; el sitio sí (`YOUVERSION_APP_KEY` o `PUBLIC_YOUVERSION_APP_KEY`).

## Ingreso con Google

El botón "Continuar con Google" usa `@react-native-google-signin/google-signin` (sin Firebase). Toma el
ID token del teléfono y lo manda al BFF (`POST /api/challenge/google`); la API lo valida (D-63: ningún
secreto va en la app, el client ID es público). Sin `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` el botón no aparece.

1. En Google Cloud Console, crear un cliente OAuth **web** (su ID es el `webClientId`) y uno **Android**
   con el paquete `uy.elancla.desafio` y las huellas SHA-1 de abajo.
2. Compilar con el ID web: `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<id>.apps.googleusercontent.com bun run prebuild`
   (y `bundleRelease`/`assembleDebug`); la variable se incrusta al empaquetar el JS.
3. Cargar el mismo ID web en `GOOGLE_OAUTH_CLIENT_IDS` de la API (ver `docs/runbooks/challenge.md`).

Huellas SHA-1 (no son secretas):

| Clave | SHA-1 |
|---|---|
| Debug (la del template de `expo prebuild`) | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` |
| Subida (`desafio-upload.jks`) | `1E:A4:D3:90:CF:8E:1E:C6:5A:52:8A:28:2E:A0:2C:E7:2D:F3:6D:50` |
| Firma de Play, clásica (Android 16 o anterior) | `93:B2:E3:F7:3A:8B:D9:8A:D3:8D:4C:60:EA:70:89:D3:43:B0:8D:7C` |
| Firma de Play, híbrida (parte clásica) | `19:F9:24:72:49:C7:BD:1B:D6:4D:6B:55:CD:CF:61:34:E6:4B:C9:45` |
| Firma de Play, híbrida poscuántica (**la que presenta Android 17+**) | `E0:6D:9B:E5:53:D5:D8:AE:F6:3E:B8:93:93:A2:9D:9D:08:30:CB:51` |

Cada huella necesita su propio cliente OAuth **Android** (paquete `uy.elancla.desafio`), y todos tienen
que estar **en el mismo proyecto de Google Cloud que el cliente web** que se compila en la app. Si no,
Google rechaza el ingreso después de elegir la cuenta (código 10) con "Android clients and Web clients
must be in the same project". Play Console solo muestra la huella clásica: las de la firma híbrida se
leen de la app instalada desde Play.

- Recalcular las de un keystore: `keytool -list -v -keystore <archivo> -alias <alias>`.
- Leer las de la app instalada: `adb shell pm path uy.elancla.desafio`, `adb pull <base.apk>` y
  `apksigner verify --print-certs -v base.apk` (build-tools 37 o superior).
- Ver el motivo real de un fallo: `adb logcat Auth:V SignIn:V *:S` mientras se intenta ingresar.

El `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` es el cliente web **del Desafío**. No es el `GOOGLE_CLIENT_ID` del
`.env` de la raíz, que es el del ingreso al CRM y puede vivir en otro proyecto de Google.

## Compilar el release (local)

Requiere JDK 21 y el Android SDK (`ANDROID_HOME`). En WSL, el `java` 25 del PATH no arranca Gradle
y `ANDROID_SDK_ROOT` apunta al SDK de Windows (Gradle falla si difiere de `ANDROID_HOME`), así que se
fijan ambos:

```bash
bun run prebuild
cd android && env -u ANDROID_SDK_ROOT JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ./gradlew bundleRelease
```

El AAB sale en `android/app/build/outputs/bundle/release/app-release.aab`.

### Clave de subida

La clave de subida **nunca entra al repo**; Play App Signing guarda la clave final. Se genera una
vez y se guarda junto con el resto de los secretos del equipo:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/.android-keys/desafio-upload.jks \
  -alias desafio-upload -keyalg RSA -keysize 2048 -validity 10000
```

Y se declara en `~/.gradle/gradle.properties` (fuera del repo):

```properties
DESAFIO_UPLOAD_STORE_FILE=/home/<usuario>/.android-keys/desafio-upload.jks
DESAFIO_UPLOAD_STORE_PASSWORD=...
DESAFIO_UPLOAD_KEY_ALIAS=desafio-upload
DESAFIO_UPLOAD_KEY_PASSWORD=...
```

El plugin `plugins/withUploadSigning` firma el release con esa clave. Sin esas propiedades se firma
con la clave de debug, que alcanza para probar pero Play rechaza.

Cada subida a Play necesita un `android.versionCode` mayor en `app.json`.

## Prueba cerrada en Play

Las cuentas personales nuevas necesitan una **prueba cerrada con al menos 12 testers durante 14
días seguidos** antes de pedir acceso a producción. Por eso el teaser sale primero:

1. Play Console → crear la app "Desafío de verano" (gratis, app) con el paquete `uy.elancla.desafio`.
2. Completar la ficha mínima: política de privacidad (la de elancla.uy), clasificación de
   contenido, público objetivo, seguridad de los datos (el teaser no recopila datos) e ícono.
3. Pruebas → Prueba cerrada → crear el track, subir el AAB y agregar la lista de testers (emails de
   Google).
4. Compartir el link de participación; cada tester tiene que aceptar e instalar.
5. Pasados los 14 días con 12+ testers activos, pedir acceso a producción desde el panel.
