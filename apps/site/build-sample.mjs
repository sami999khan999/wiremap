import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The small Next.js shop the page shows, as each file's imports. It is written out as real
// source and read by the real analyzer, so `public/demo/graph.json` is an ordinary reading.
const PAGES = {
  "app/layout.tsx": ["components/header"],
  "app/page.tsx": ["components/product-card"],
  "app/products/[id]/page.tsx": ["components/product-card", "components/add-to-cart"],
  "app/cart/page.tsx": ["components/cart-list"],
  "app/account/page.tsx": ["lib/auth", "lib/orders"],
  "app/account/orders/page.tsx": ["lib/auth", "lib/orders"],
};
const ENDPOINTS = {
  "app/api/checkout/route.ts": ["POST", "lib/cart"],
  "app/api/products/route.ts": ["GET", "lib/products"],
  "app/api/orders/route.ts": ["GET", "lib/orders", "lib/auth"],
  "app/api/sign-in/route.ts": ["POST", "lib/auth"],
};
const PARTS = {
  "components/header.tsx": ["components/search-box", "components/logo"],
  "components/logo.tsx": [],
  "components/search-box.tsx": ["lib/products"],
  "components/product-card.tsx": ["lib/products", "components/price"],
  "components/add-to-cart.tsx": ["lib/cart"],
  "components/cart-list.tsx": ["lib/cart", "components/price"],
  "components/price.tsx": ["lib/format"],
  "components/old-banner.tsx": ["components/logo"],
  "lib/products.ts": ["lib/db"],
  "lib/cart.ts": ["lib/db"],
  "lib/auth.ts": ["lib/db"],
  "lib/orders.ts": ["lib/db", "lib/email"],
  "lib/email.ts": ["lib/orders"],
  "lib/format.ts": [],
  "lib/db.ts": [],
};

const nameOf = (path) =>
  path
    .split("/")
    .pop()
    .replace(/\W(\w)/g, (_, letter) => letter.toUpperCase());
const imports = (paths) =>
  paths.map((path) => `import { ${nameOf(path)} } from "@/${path}";`).join("\n");
const use = (paths) => `[${paths.map(nameOf).join(", ")}]`;

const here = dirname(fileURLToPath(import.meta.url));
const root = mkdtempSync(join(tmpdir(), "wiremap-sample-"));
const write = (path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
write("package.json", JSON.stringify({ name: "shop", dependencies: { next: "16", react: "19" } }));
write(
  "tsconfig.json",
  JSON.stringify({ compilerOptions: { jsx: "preserve", paths: { "@/*": ["./*"] } } }),
);
for (const [path, from] of Object.entries(PAGES))
  write(path, `${imports(from)}\n\nexport default function Page() {\n  return ${use(from)};\n}\n`);
for (const [path, [method, ...from]] of Object.entries(ENDPOINTS))
  write(
    path,
    `${imports(from)}\n\nexport async function ${method}() {\n  return Response.json(${use(from)});\n}\n`,
  );
for (const [path, from] of Object.entries(PARTS))
  write(
    path,
    `${imports(from)}\n\nexport function ${nameOf(path.replace(/\.\w+$/, ""))}() {\n  return ${use(from)};\n}\n`,
  );

const out = join(here, "public/demo/graph.json");
const ran = spawnSync(
  process.execPath,
  [join(here, "../cli/dist/index.js"), "analyze", root, "--name", "you/shop", "--out", out],
  { stdio: "inherit" },
);
rmSync(root, { recursive: true, force: true });
if (ran.status !== 0) process.exit(ran.status ?? 1);
writeFileSync(out, readFileSync(out, "utf8").replaceAll('"you/shop"', '"shop"'));
