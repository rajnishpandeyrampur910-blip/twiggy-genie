import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { config } from "dotenv";

config({ path: ".env.local" });
config({ path: ".env" });
const require = createRequire(import.meta.url);
const result = spawnSync(process.execPath, [resolve("node_modules/prisma/build/index.js"), "generate"], {
  encoding: "utf8", maxBuffer: 10 * 1024 * 1024,
});
if (result.status === 0) {
  process.stdout.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");
} else {
  const output = (result.stdout ?? "") + (result.stderr ?? "");
  let verified = false;
  // Windows can lock the native engine while another Node process uses it.
  // Reuse it only when the generated client embeds this exact schema and the
  // installed client and engine versions both match.
  if (process.platform === "win32" && /EPERM:.*rename[^\n]*query_engine-windows\.dll\.node/i.test(output)) {
    try {
      const generated = resolve("node_modules/.prisma/client");
      const url = process.env.DATABASE_URL ?? "";
      const schema = /^postgres(?:ql)?:\/\//i.test(url) ? "prisma/schema.postgresql.prisma" :
        /^libsql:\/\//i.test(url) ? "prisma/schema.turso.prisma" : "prisma/schema.prisma";
      const source = readFileSync(schema, "utf8");
      const clientSource = readFileSync(resolve(generated, "index.js"), "utf8");
      const match = clientSource.match(/"inlineSchema":\s*(".*")/);
      // Prisma may reorder model-level indexes and constraints when formatting
      // the embedded schema. Their order does not change the data model.
      const tokens = (value) => JSON.stringify(value.replace(/\r\n/g, "\n")
        .replace(/(?:^[ \t]*@@[^\n]*\n)+/gm, (block) => block.split("\n").filter(Boolean).sort().join("\n") + "\n")
        .match(/"(?:\\.|[^"\\])*"|[^\s"]+/g));
      const client = require("@prisma/client").Prisma.prismaVersion;
      const engine = require(resolve(generated, "query_engine-windows.dll.node")).version();
      verified = Boolean(match && tokens(JSON.parse(match[1])) === tokens(source) &&
        client.client === require("@prisma/client/package.json").version && client.engine === engine.commit);
      if (verified) copyFileSync(schema, resolve(generated, "schema.prisma"));
    } catch { verified = false; }
  }
  if (verified) {
    console.warn("Prisma engine is locked on Windows. Reusing the verified matching client and engine.");
  } else {
    process.stderr.write(output || String(result.error ?? "Prisma generation failed."));
    process.exitCode = result.status || 1;
  }
}
