import fs from "node:fs";
import { randomBytes } from "node:crypto";
if (!fs.existsSync(".env")) {
  const key = () => randomBytes(24).toString("hex");
  const pg = key();
  fs.writeFileSync(
    ".env",
    "PG_PASSWORD=" +
      pg +
      '\nDATABASE_URL="postgresql://carlinhos:' +
      pg +
      '@127.0.0.1:5439/carlinhos"\nADMIN_PASSWORD="' +
      key().slice(0, 18) +
      '"\nSESSION_KEY="' +
      key() +
      '"\n',
    { mode: 0o600 },
  );
  console.log(
    "Arquivo .env criado. Consulte ADMIN_PASSWORD para entrar na oficina.",
  );
}
