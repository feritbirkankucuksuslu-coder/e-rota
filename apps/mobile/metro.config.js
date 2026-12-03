// Expo varsayılan Metro ayarı. Çalışma alanı (workspace) paketleri kök node_modules
// üzerinden çözülür; paketlerdeki TS dosyalarına verilen ".js" uzantılı içe aktarmalar
// gerektiğinde ".ts" dosyasına yönlendirilir.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = defaultResolve ?? context.resolveRequest;
  if (moduleName.startsWith('.') && moduleName.endsWith('.js')) {
    try {
      return resolve(context, moduleName.slice(0, -3) + '.ts', platform);
    } catch {
      // .ts yoksa olduğu gibi çöz
    }
  }
  return resolve(context, moduleName, platform);
};

module.exports = config;
