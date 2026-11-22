/**
 * SQL migration runner.
 *
 * `drizzle-kit migrate` is not usable in this repo. The 21 files in `drizzle/` are
 * hand-written SQL, while `drizzle/meta/_journal.json` only tracks `0000_init` and
 * `0006_complete_db_tables`. Running drizzle-kit would skip everything in between and
 * leave the database half-built.
 *
 * This runner does the simple thing instead: sort the `.sql` files by name, apply the
 * ones that are not recorded yet, and record every applied file with its checksum in
 * `schema_migrations`. A file that changed after it was applied aborts the run, so a
 * drifted migration is reported instead of silently ignored.
 *
 * Usage:
 *   node --import tsx/esm src/db/migrate.ts
 *   node --import tsx/esm src/db/migrate.ts --dry-run
 *   node --import tsx/esm src/db/migrate.ts --status
 */

import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import postgres from 'postgres';

loadEnv();

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'drizzle'
);

/** Arbitrary but stable key so two runners cannot apply the same file at once. */
const ADVISORY_LOCK_KEY = 8842317;

const LEDGER_DDL = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY,
    checksum text NOT NULL,
    applied_at timestamptz NOT NULL DEFAULT now()
  )
`;

interface CliArgs {
  dryRun: boolean;
  statusOnly: boolean;
  baseline: boolean;
  help: boolean;
}

interface MigrationFile {
  name: string;
  checksum: string;
  sql: string;
}

function parseArgs(argv: string[]): CliArgs {
  return {
    dryRun: argv.includes('--dry-run'),
    statusOnly: argv.includes('--status'),
    baseline: argv.includes('--baseline'),
    help: argv.includes('--help') || argv.includes('-h'),
  };
}

function printHelp(): void {
  console.log(`Migrasi database dari file SQL di drizzle/

Pemakaian:
  npm run db:migrate              terapkan semua migrasi yang belum tercatat
  npm run db:migrate -- --dry-run  tampilkan rencana tanpa menyentuh database
  npm run db:migrate -- --status   tampilkan status tercatat vs belum
  npm run db:migrate -- --baseline tandai semua file sekarang sebagai sudah diterapkan

--baseline hanya untuk database lama yang sudah punya skema lengkap tapi belum punya
tabel schema_migrations (misal dibuat lewat drizzle-kit push). Perintah ini TIDAK
menjalankan SQL apa pun, hanya mencatat supaya migrasi berikutnya bisa berjalan.

Variabel lingkungan:
  DATABASE_URL  koneksi PostgreSQL (default mengikuti src/config/unifiedConfig.ts)

Tabel pencatat: public.schema_migrations (name, checksum, applied_at)`);
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

async function loadMigrations(): Promise<MigrationFile[]> {
  const entries = await readdir(MIGRATIONS_DIR, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const loaded: MigrationFile[] = [];
  for (const name of files) {
    const sql = await readFile(path.join(MIGRATIONS_DIR, name), 'utf8');
    loaded.push({ name, checksum: sha256(sql), sql });
  }
  return loaded;
}

async function ledgerExists(sql: postgres.Sql): Promise<boolean> {
  const rows = await sql.unsafe<{ exists: boolean }[]>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = 'schema_migrations'
     ) AS exists`
  );
  return rows[0]?.exists === true;
}

async function readApplied(sql: postgres.Sql): Promise<Map<string, string>> {
  if (!(await ledgerExists(sql))) {
    return new Map();
  }
  const rows = await sql.unsafe<{ name: string; checksum: string }[]>(
    'SELECT name, checksum FROM schema_migrations ORDER BY name'
  );
  return new Map(rows.map((row) => [row.name, row.checksum]));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    return;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl && !args.dryRun) {
    // unifiedConfig has a localhost default, but an explicit URL is required for real runs
    // so a missing .env cannot quietly migrate the wrong database.
    console.error('DATABASE_URL belum diset. Isi .env atau ekspor variabelnya dulu.');
    process.exitCode = 1;
    return;
  }

  const migrations = await loadMigrations();
  if (migrations.length === 0) {
    console.error(`Tidak ada file .sql di ${MIGRATIONS_DIR}`);
    process.exitCode = 1;
    return;
  }

  const target = databaseUrl ?? '(tidak dibuka, mode dry-run tanpa DATABASE_URL)';
  const host = target.replace(/:\/\/[^@]*@/, '://***@');
  console.log(`Folder migrasi : ${MIGRATIONS_DIR}`);
  console.log(`Jumlah file    : ${migrations.length}`);
  console.log(`Database       : ${host}`);
  console.log('');

  if (!databaseUrl) {
    for (const migration of migrations) {
      console.log(`  belum dicek  ${migration.name}`);
    }
    return;
  }

  const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} });

  try {
    // max: 1 keeps every query on the same physical connection, so the advisory lock
    // taken here also guards the inserts below.
    await sql.unsafe(`SELECT pg_advisory_lock(${ADVISORY_LOCK_KEY})`);

    const applied = await readApplied(sql);

    const pending: MigrationFile[] = [];
    let checksumDrift = false;

    for (const migration of migrations) {
      const recorded = applied.get(migration.name);
      if (!recorded) {
        pending.push(migration);
        continue;
      }
      if (recorded !== migration.checksum) {
        checksumDrift = true;
        console.error(
          `CHECKSUM BERUBAH ${migration.name}\n  tercatat: ${recorded}\n  sekarang: ${migration.checksum}\n` +
            '  File yang sudah pernah diterapkan tidak boleh diubah. Buat migrasi baru.'
        );
      }
    }

    const missingOnDisk = [...applied.keys()].filter(
      (name) => !migrations.some((migration) => migration.name === name)
    );
    for (const name of missingOnDisk) {
      console.warn(`PERINGATAN: ${name} tercatat sudah diterapkan tapi filenya tidak ada di drizzle/`);
    }

    if (checksumDrift) {
      process.exitCode = 1;
      return;
    }

    if (args.statusOnly) {
      const appliedCount = migrations.length - pending.length;
      console.log(`Tercatat : ${appliedCount} file`);
      console.log(`Menunggu : ${pending.length} file`);
      for (const migration of migrations) {
        const mark = applied.has(migration.name) ? 'applied' : 'pending';
        console.log(`  ${mark.padEnd(8)} ${migration.name}`);
      }
      return;
    }

    if (pending.length === 0 && !args.baseline) {
      console.log(`Semua ${migrations.length} migrasi sudah diterapkan. Tidak ada yang dijalankan.`);
      return;
    }

    if (args.baseline) {
      if (applied.size > 0) {
        console.error(
          `Baseline dibatalkan: schema_migrations sudah berisi ${applied.size} baris. ` +
            'Baseline hanya boleh sekali, sebelum ada migrasi yang benar-benar dijalankan.'
        );
        process.exitCode = 1;
        return;
      }

      const existing = await sql.unsafe<{ count: string }[]>(
        `SELECT count(*)::text AS count FROM information_schema.tables
         WHERE table_schema = 'public' AND table_name <> 'schema_migrations'`
      );
      const existingTables = Number(existing[0]?.count ?? '0');
      if (existingTables === 0) {
        console.error(
          'Baseline dibatalkan: database masih kosong. Jalankan db:migrate biasa supaya SQL-nya benar-benar dieksekusi.'
        );
        process.exitCode = 1;
        return;
      }

      if (args.dryRun) {
        console.log(
          `Dry-run baseline: ${migrations.length} file akan dicatat sebagai sudah diterapkan ` +
            `(${existingTables} tabel terdeteksi). Tidak ada SQL yang dijalankan.`
        );
        return;
      }

      await sql.unsafe(LEDGER_DDL);
      await sql.begin(async (tx) => {
        for (const migration of migrations) {
          await tx.unsafe('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [
            migration.name,
            migration.checksum,
          ]);
        }
      });

      console.log(
        `Baseline selesai: ${migrations.length} file dicatat sebagai sudah diterapkan ` +
          `(${existingTables} tabel terdeteksi). Tidak ada SQL yang dijalankan.`
      );
      return;
    }

    if (args.dryRun) {
      console.log(`Rencana (dry-run), ${pending.length} file akan diterapkan:`);
      for (const migration of pending) {
        console.log(`  akan diterapkan  ${migration.name}`);
      }
      console.log('Tidak ada perubahan yang ditulis ke database.');
      return;
    }

    await sql.unsafe(LEDGER_DDL);

    let appliedNow = 0;
    for (const migration of pending) {
      const startedAt = Date.now();
      try {
        await sql.begin(async (tx) => {
          await tx.unsafe(migration.sql);
          await tx.unsafe('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [
            migration.name,
            migration.checksum,
          ]);
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`GAGAL ${migration.name}: ${message}`);
        console.error('Transaksi file ini dibatalkan. Perbaiki file lalu jalankan ulang.');
        process.exitCode = 1;
        return;
      }
      appliedNow += 1;
      console.log(`  ok  ${migration.name} (${Date.now() - startedAt} ms)`);
    }

    const total = (await readApplied(sql)).size;
    console.log('');
    console.log(`Selesai. Diterapkan sekarang: ${appliedNow}, total tercatat: ${total}.`);
  } finally {
    try {
      await sql.unsafe(`SELECT pg_advisory_unlock(${ADVISORY_LOCK_KEY})`);
    } catch {
      // Connection may already be broken; the lock dies with the session anyway.
    }
    await sql.end({ timeout: 5 });
  }
}

await main();
