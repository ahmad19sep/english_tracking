// Served as /sw.js. The cache name carries the build id, so every deploy installs a new worker
// and the activate step deletes the previous caches (no stale shell, no unbounded growth).
export const dynamic = "force-static";

const BUILD = (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.BUILD_ID ?? "dev").slice(0, 12);

const SOURCE = "/* Service worker: cached app shell and a clear offline state.\n * - Static build assets: cache first (they are content-hashed and immutable).\n * - Page navigations: network first; offline → the cached offline page.\n * - Personal pages and data are never cached (privacy, and they must be fresh).\n * Drafts survive offline because the editors save them to localStorage. */\nconst VERSION = \"ascend-__BUILD__\";\nconst SHELL = [\"/offline\", \"/manifest.webmanifest\", \"/icons/icon-192.png\", \"/icons/icon-512.png\", \"/icons/maskable-512.png\"];\n\nself.addEventListener(\"install\", (event) => {\n  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));\n});\n\nself.addEventListener(\"activate\", (event) => {\n  event.waitUntil(\n    caches\n      .keys()\n      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))\n      .then(() => self.clients.claim()),\n  );\n});\n\nself.addEventListener(\"fetch\", (event) => {\n  const req = event.request;\n  if (req.method !== \"GET\") return;\n  const url = new URL(req.url);\n  if (url.origin !== self.location.origin) return;\n\n  if (url.pathname.startsWith(\"/_next/static/\") || url.pathname.startsWith(\"/icons/\")) {\n    event.respondWith(\n      caches.match(req).then(\n        (hit) =>\n          hit ||\n          fetch(req).then((res) => {\n            if (res.ok) {\n              const copy = res.clone();\n              caches.open(VERSION).then((c) => c.put(req, copy));\n            }\n            return res;\n          }),\n      ),\n    );\n    return;\n  }\n\n  if (req.mode === \"navigate\") {\n    event.respondWith(fetch(req).catch(() => caches.match(\"/offline\").then((r) => r || new Response(\"Offline\", { status: 503 }))));\n  }\n});\n";

export function GET() {
  return new Response(SOURCE.replace("__BUILD__", BUILD), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
