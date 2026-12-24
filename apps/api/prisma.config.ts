import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma CLI settings (migrate, generate, studio). The app itself connects
// through PrismaService using DATABASE_URL.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection: on Neon that's DIRECT_URL.
    url: process.env['DIRECT_URL'],
  },
});
