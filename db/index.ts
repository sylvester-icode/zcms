import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import postgres from 'postgres';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

const url = process.env.DATABASE_URL ?? '';
const isNeon = url.includes('neon.tech');
const isExternalSsl =
  url.includes('render.com') || url.includes('sslmode=require');

export const db = isNeon
  ? drizzleNeon(neon(url), { schema })
  : drizzlePostgres(
      postgres(url || 'postgres://localhost:5432/zcms', {
        prepare: false,
        ssl: isExternalSsl ? { rejectUnauthorized: false } : false,
      }),
      { schema }
    );
