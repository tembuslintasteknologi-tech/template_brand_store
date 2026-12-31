// Test suite harus deterministik dan tidak menyentuh Redis milik developer.
// Nilai kosong mencegah dotenv di unifiedConfig mengisi REDIS_URL dari .env,
// sehingga getRedisClient() memakai ioredis-mock.
process.env.REDIS_URL = '';
