/** Local adapter only. The deployed Worker uses Cloudflare D1 directly. */
export function sqliteD1(sqlite) {
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      function bind(...args) {
        return {
          bind,
          async first() {
            return statement.get(...args) ?? null;
          },
          async all() {
            return { results: statement.all(...args) };
          },
          async run() {
            return { success: true, meta: { changes: statement.run(...args).changes } };
          },
        };
      }
      return bind();
    },
  };
}
