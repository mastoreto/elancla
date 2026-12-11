# Desafío de verano — app Android

App Expo del Desafío (D-65), id `uy.elancla.desafio`. Por ahora es el **teaser "Próximamente"**
(tramo WS0 de la [fase 1.13](../../docs/implementation/phases/1-content/1.13-challenge-participants.md)):
una sola pantalla para abrir la prueba cerrada de Google Play. La app funcional (WS4) la reemplaza
como actualización.

Solo Android: iOS se cubre con la PWA del sitio (D-64). `android/` se genera (CNG) y no se commitea;
todo lo nativo se configura en `app.json` y en `plugins/`.

## Desarrollo

```bash
bun run start            # Metro; abrir con un development build o un emulador
bun run check-types
bun run test
```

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
