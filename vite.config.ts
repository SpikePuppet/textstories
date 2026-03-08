import { readFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function devGameLoaderPlugin(): Plugin {
  return {
    name: "dev-game-loader",
    configureServer(server) {
      server.middlewares.use("/__game", async (req, res, next) => {
        if (req.method !== "GET") {
          next();
          return;
        }

        const configuredPath = process.env.GAME_FILE_PATH;
        if (!configuredPath) {
          res.statusCode = 404;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("x-game-source", "none");
          res.end(JSON.stringify({ error: "No development game file configured." }));
          return;
        }

        const resolvedPath = path.isAbsolute(configuredPath)
          ? configuredPath
          : path.resolve(server.config.root, configuredPath);

        try {
          const fileContents = await readFile(resolvedPath, "utf8");
          JSON.parse(fileContents);

          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("x-game-source", "env");
          res.end(fileContents);
        } catch (error) {
          console.error("[dev-game-loader] Failed to load GAME_FILE_PATH", error);

          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("x-game-source", "env");
          res.end(JSON.stringify({ error: "Unable to load development game file." }));
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), devGameLoaderPlugin()]
});
