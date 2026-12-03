type Value = string | number | null;

interface Statement {
  bind(...values: Value[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number | bigint } }>;
}

export interface ApiEnv {
  DB: { prepare(sql: string): Statement };
}
