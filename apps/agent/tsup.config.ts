import { defineConfig } from "tsup";

import { workspaceAliases } from "../../tools/vitest-workspace-aliases.js";

export default defineConfig({
  clean: true,
  entry: {
    index: "src/index.ts",
    main: "src/main.ts",
  },
  external: ["@fastify/middie", "@fastify/websocket", "fastify", "pino"],
  esbuildOptions(options) {
    options.alias = {
      ...options.alias,
      ...workspaceAliases,
    };
  },
  format: ["esm"],
  noExternal: [/^@droid-webscr\//],
  platform: "node",
  shims: false,
  sourcemap: true,
  splitting: false,
  target: "node24",
});
