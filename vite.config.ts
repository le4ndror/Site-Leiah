import { fileURLToPath, URL } from "node:url"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    outDir: "frontend-dist",
    cssCodeSplit: false,
    rolldownOptions: {
      input: "./src/main.tsx",
      output: { entryFileNames: "project-folders.js", assetFileNames: "project-folders[extname]" },
    },
  },
})
