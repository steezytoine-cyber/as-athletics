import { PGlite } from "@electric-sql/pglite"; import type { Db, Query } from "../lib/booking/store";
/** A real Postgres that lives in memory and vanishes after the test. Never the live one. */
export const memory = () => { const pg = new PGlite(), on = (x: Pick<PGlite, "query">): Query => (sql, v) => x.query(sql, v) as ReturnType<Query>; return { pg, q: Object.assign(on(pg), { tx: <T>(f: (q: Query) => Promise<T>) => pg.transaction((t) => f(on(t as never))) as Promise<T> }) as Db }; };
