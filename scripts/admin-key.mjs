import { createHash, randomBytes } from "node:crypto";

const email = process.argv[2]?.trim().toLowerCase();
if (!process.stdout.isTTY || !email || !/^[a-z0-9_+.'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)) {
  console.error("Run node scripts/admin-key.mjs <email> in a private interactive terminal.");
  process.exit(1);
}

const key = randomBytes(32).toString("hex");
const digest = createHash("sha256").update(key).digest("hex");
console.log("Copy this access key to the administrator's password manager now. Do not store it in source or logs.");
console.log(key);
console.log("Merge this entry into ADMIN_ACCOUNTS_JSON on the server.");
console.log(JSON.stringify({ [email]: digest }));
