import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import postgres from 'postgres';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

const url = process.env.DATABASE_URL!;
const isNeon = url.includes('neon.tech');
const isRenderExternal =
  url.includes('render.com') || url.includes('sslmode=require');

export const db = isNeon
  ? drizzleNeon(neon(url), { schema })
  : drizzlePostgres(
      postgres(url, {
        prepare: false,
        ssl: isRenderExternal ? { rejectUnauthorized: false } : false,
      }),
      { schema }
    );
