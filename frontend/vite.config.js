import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
    server: {
        host: "0.0.0.0",
            port: 5173,
                proxy: {
                      "/api": {
                              target: "https://surprising-happiness-production-6b1f86ad.up.railway.app",
                                      changeOrigin: true
                                            }
                                                }
                                                  }
                                                  });