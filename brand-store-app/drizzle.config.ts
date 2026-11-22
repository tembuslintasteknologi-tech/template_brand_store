import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

loadEnv();

// Self-contained on purpose. The previous version imported `src/config/unifiedConfig.js`,
// which drizzle-kit cannot resolve because it bundles the config with esbuild and the
// `.js` specifier points at a TypeScript source file.
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/brand_store',
  },
});
