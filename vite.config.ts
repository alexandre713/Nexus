
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// Fix: Import process to resolve type error for process.cwd() in TypeScript
import process from 'node:process';

export default defineConfig(({ mode }) => {
  // Carrega variáveis do .env e também do ambiente do processo (OS/Docker/Cloud)
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    define: {
      'process.env': JSON.stringify({
        API_KEY: env.API_KEY || process.env.API_KEY || "",
        GEMINI_API_KEY: env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || "",
        NODE_ENV: env.NODE_ENV || process.env.NODE_ENV || "development",
        VITE_SUPABASE_URL: env.VITE_SUPABASE_URL || env.SUPABASE_URL || process.env.SUPABASE_URL || "",
        VITE_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || ""
      })
    },
    build: {
      outDir: 'dist',
      sourcemap: false
    }
  };
});
