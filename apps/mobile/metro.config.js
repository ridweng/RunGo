const { getDefaultConfig } = require("expo/metro-config");
const fs = require("node:fs");
const path = require("node:path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");
const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if ((moduleName.startsWith("./") || moduleName.startsWith("../")) && moduleName.endsWith(".js")) {
    const originDir = path.dirname(context.originModulePath);
    const withoutJs = moduleName.slice(0, -3);
    const candidates = [
      path.resolve(originDir, `${withoutJs}.ts`),
      path.resolve(originDir, `${withoutJs}.tsx`),
      path.resolve(originDir, withoutJs, "index.ts"),
      path.resolve(originDir, withoutJs, "index.tsx"),
    ];
    const match = candidates.find((candidate) => fs.existsSync(candidate));
    if (match) {
      return {
        type: "sourceFile",
        filePath: match,
      };
    }
  }

  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
