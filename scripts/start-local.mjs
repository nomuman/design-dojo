import { cp } from "node:fs/promises";

process.env.HOSTNAME = "127.0.0.1";
for (const name of ["public", ".next/static"]) {
  await cp(name, ".next/standalone/" + name, { recursive: true });
}
await import("../.next/standalone/server.js");
