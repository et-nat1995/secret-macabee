import { brandName } from "./brand";

type Assets = { javascript: string; css: string };

const commonHeaders = {
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "content-security-policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com",
};

const shell = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="description" content="A private Chanukah gift exchange.">
  <meta name="theme-color" content="#101d39">
  <title>${brandName} | Chanukah Gift Exchange</title>
  <link rel="stylesheet" href="/app.css">
  <script type="module" src="/app.js"></script>
</head>
<body><div id="root"></div><noscript>Enable JavaScript to use ${brandName}.</noscript></body>
</html>`;

export function createSiteWorker<Env>(
  assets: Assets,
  api: (request: Request, env: Env) => Promise<Response>,
) {
  const staticPaths: Record<string, [string, string]> = {
    "/": ["text/html; charset=utf-8", shell],
    "/app.js": ["text/javascript; charset=utf-8", assets.javascript],
    "/app.css": ["text/css; charset=utf-8", assets.css],
  };
  return {
    async fetch(request: Request, env: Env): Promise<Response> {
      const { pathname } = new URL(request.url);
      if (pathname.startsWith("/api/")) {
        const response = await api(request, env);
        const headers = new Headers(response.headers);
        for (const [key, value] of Object.entries(commonHeaders)) headers.set(key, value);
        headers.set("cache-control", "no-store");
        return new Response(response.body, { status: response.status, headers });
      }
      const entry = Object.hasOwn(staticPaths, pathname) ? staticPaths[pathname] : null;
      if (!entry) return new Response("Not found", { status: 404, headers: commonHeaders });
      if (!["GET", "HEAD"].includes(request.method)) {
        return new Response("Method not allowed", {
          status: 405,
          headers: { ...commonHeaders, allow: "GET, HEAD" },
        });
      }
      return new Response(request.method === "HEAD" ? null : entry[1], {
        headers: { ...commonHeaders, "content-type": entry[0], "cache-control": "no-cache" },
      });
    },
  };
}
