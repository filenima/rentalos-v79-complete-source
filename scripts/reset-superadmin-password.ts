// scripts/reset-superadmin-password.ts — بازنشانی رمز سوپرادمین به مقدار مشخص
// اجرا: bun scripts/reset-superadmin-password.ts [new-password]
import { Database } from "bun:sqlite";
import { hashPassword } from "../lib/platform-auth";

async function main() {
  const newPassword = process.argv[2] || "Rental@1404";
  const db = new Database("db/custom.db");

  const admin = db.query("SELECT id, username FROM SuperAdmin LIMIT 1").get() as {
    id: string;
    username: string;
  } | null;
  if (!admin) {
    console.error("هیچ سوپرادمینی یافت نشد");
    process.exit(1);
  }

  const hashed = await hashPassword(newPassword);
  db.run("UPDATE SuperAdmin SET password = ?, updatedAt = datetime('now') WHERE id = ?", [
    hashed,
    admin.id,
  ]);

  // اطمینان از فعال بودن
  db.run("UPDATE SuperAdmin SET isActive = 1 WHERE id = ?", [admin.id]);

  console.log(`رمز سوپرادمین «${admin.username}» با موفقیت بازنشانی شد.`);
  db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
