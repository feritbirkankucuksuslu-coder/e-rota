// Windows MAX_PATH: CMake uzun nesne klasörlerini kısaltsın diye
// android/app/build.gradle defaultConfig'e -DCMAKE_OBJECT_PATH_MAX=128 ekler.
const { withAppBuildGradle } = require('expo/config-plugins');

const LINE = 'externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=128" } }';

function addCmakeArg(src) {
  if (src.includes('CMAKE_OBJECT_PATH_MAX')) return src;
  return src.replace(/defaultConfig\s*\{/, (m) => `${m}\n        ${LINE}`);
}

module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    c.modResults.contents = addCmakeArg(c.modResults.contents);
    return c;
  });
module.exports.addCmakeArg = addCmakeArg;
