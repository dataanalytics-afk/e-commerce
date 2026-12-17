import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

/** node-postgres, pglite, postgres-js: koi bhi drizzle pg instance chalega */
export type Db = PgDatabase<PgQueryResultHKT, any>;
