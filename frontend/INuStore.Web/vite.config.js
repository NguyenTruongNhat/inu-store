import { fileURLToPath, URL } from "node:url";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const projectDirectory = fileURLToPath(new URL(".", import.meta.url));
  const { API_PROXY_TARGET } = loadEnv(
    mode,
    projectDirectory,
    "API_PROXY_TARGET",
  );

  return {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    server: {
      proxy: {
        "^/api/": {
          target: API_PROXY_TARGET,
          changeOrigin: true,
          // The local ASP.NET Core development certificate can be self-signed.
          secure: API_PROXY_TARGET !== "https://localhost:7005",
        },
      },
    },
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
    ],
  };
});
