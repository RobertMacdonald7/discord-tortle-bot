import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { createAssignmentsHandler } from "./src/server/assignments-handler.ts";
import { createAssignmentsReader } from "./src/server/cosmos.ts";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "COSMOS_ENDPOINT");
  const getAssignments = createAssignmentsReader(env.COSMOS_ENDPOINT);

  return {
    plugins: [
      react(),
      {
        name: "role-assignments-api",
        configureServer(server) {
          server.middlewares.use("/api/assignments", createAssignmentsHandler(getAssignments));
        },
      },
    ],
    server: { host: "127.0.0.1", strictPort: true },
  };
});
