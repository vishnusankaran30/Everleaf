import bcrypt from "bcryptjs";

const pw = process.argv[2];
if (!pw || pw.length < 8) {
  console.error('Usage: npm run hash-password -- "your password (8+ chars)"');
  process.exit(1);
}
const BACKSLASH = String.fromCharCode(92);
const hash = bcrypt.hashSync(pw, 12);
console.log("\nVercel dashboard / .env (paste as-is in Vercel):\n");
console.log(`ADMIN_PASSWORD_HASH=${hash}`);
console.log("\nFor .env.local (Next.js expands $ — escape each one):\n");
console.log(`ADMIN_PASSWORD_HASH=${hash.split("$").join(String.fromCharCode(92) + "$")}\n`);
