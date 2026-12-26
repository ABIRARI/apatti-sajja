// Creates .env.local with a random admin password and session secret.
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

if (existsSync(".env.local")) {
  console.log(".env.local already exists. It was not changed; your login is in that file.");
  process.exit(0);
}
const email = process.argv[2] || "admin@example.com";
const password = randomBytes(9).toString("base64url");
writeFileSync(".env.local", `ADMIN_EMAIL=${email}\nADMIN_PASSWORD=${password}\nSESSION_SECRET=${randomBytes(32).toString("hex")}\n`, { mode: 0o600 });
console.log(`Admin login created:\n  Email:    ${email}\n  Password: ${password}\nSaved in .env.local`);
