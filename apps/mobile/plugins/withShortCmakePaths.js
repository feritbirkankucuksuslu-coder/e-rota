// Windows MAX_PATH: CMake ara derleme klasörünü kısa bir yola (C:/x) taşır;
// aksi halde react-native-safe-area-context nesne klasörü 248 karakteri aşıyor.
// Yalnız Windows'ta prebuild edilirse uygulanır.
const { withAppBuildGradle } = require('expo/config-plugins');

const LINE = 'externalNativeBuild { cmake { buildStagingDirectory "C:/x" } }';

function addStagingDir(src) {
  if (src.includes('buildStagingDirectory')) return src;
  return src.replace(/^android\s*\{/m, (m) => `${m}\n    ${LINE}`);
}

module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    if (process.platform === 'win32') c.modResults.contents = addStagingDir(c.modResults.contents);
    return c;
  });
module.exports.addStagingDir = addStagingDir;
