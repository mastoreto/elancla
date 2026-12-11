// Signs release builds with the Play upload key (D-65). The key and its passwords live outside the
// repo, in ~/.gradle/gradle.properties (DESAFIO_UPLOAD_*). Without them the release falls back to
// the debug key, which is enough to try a build but Play rejects.
const { withAppBuildGradle } = require('expo/config-plugins');

const UPLOAD_SIGNING_CONFIG = `
        upload {
            if (project.hasProperty('DESAFIO_UPLOAD_STORE_FILE')) {
                storeFile file(DESAFIO_UPLOAD_STORE_FILE)
                storePassword DESAFIO_UPLOAD_STORE_PASSWORD
                keyAlias DESAFIO_UPLOAD_KEY_ALIAS
                keyPassword DESAFIO_UPLOAD_KEY_PASSWORD
            }
        }`;

const RELEASE_SIGNING = `signingConfig project.hasProperty('DESAFIO_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug`;

function addUploadSigning(buildGradle) {
  if (buildGradle.includes('DESAFIO_UPLOAD_STORE_FILE')) return buildGradle;
  return buildGradle
    .replace(/signingConfigs \{/, `signingConfigs {${UPLOAD_SIGNING_CONFIG}`)
    .replace(
      /(release \{[\s\S]*?)signingConfig signingConfigs\.debug/,
      `$1${RELEASE_SIGNING}`
    );
}

module.exports = function withUploadSigning(config) {
  return withAppBuildGradle(config, (gradleConfig) => {
    gradleConfig.modResults.contents = addUploadSigning(
      gradleConfig.modResults.contents
    );
    return gradleConfig;
  });
};
