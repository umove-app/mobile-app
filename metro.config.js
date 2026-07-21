const fs = require("fs");
const path = require("path");

const { getDefaultConfig } = require("expo/metro-config");
const { getConfig } = require("@expo/config");

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

const appDir = path.join(projectRoot, "app");
const srcAppDir = path.join(projectRoot, "src", "app");
const logPrefix = "[metro]";

try {
  const { exp } = getConfig(projectRoot, { skipSDKVersionRequirement: true });
  const routerRoot =
    exp?.extra?.router?.root ?? (fs.existsSync(srcAppDir) ? "src/app" : "app");
  console.log(`${logPrefix} router.root=${routerRoot}`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.log(`${logPrefix} router.root=app (config read failed: ${message})`);
}

console.log(`${logPrefix} app dir exists=${fs.existsSync(appDir)}`);
console.log(`${logPrefix} src/app dir exists=${fs.existsSync(srcAppDir)}`);

config.transformer = {
  ...config.transformer,
  unstable_allowRequireContext: true,
};

module.exports = config;
