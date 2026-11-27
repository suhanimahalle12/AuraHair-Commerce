/* eslint-disable no-console -- standalone CLI script, console is its UI */
import mongoose from "mongoose";
import { existsSync } from "node:fs";
import path from "node:path";
import { hashPassword } from "../backend/lib/auth/passwords";
import { UserModel } from "../backend/models/User";

function loadEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (existsSync(envPath)) process.loadEnvFile(envPath);
}

async function main() {
  loadEnv();
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ojas";
  console.log("Connecting to database...");
  await mongoose.connect(uri);

  const newPassword = "AdminPassword@123";
  const newPasswordHash = await hashPassword(newPassword);

  const adminUsers = await UserModel.find({ role: "admin" });
  console.log(`Found ${adminUsers.length} admin accounts.`);

  if (adminUsers.length === 0) {
    console.log("Creating default admin account admin@ojas.in ...");
    await UserModel.create({
      name: "Admin User",
      email: "admin@ojas.in",
      role: "admin",
      passwordHash: newPasswordHash,
      active: true,
      emailVerifiedAt: new Date(),
    });
    console.log("Created admin@ojas.in with password:", newPassword);
  } else {
    for (const u of adminUsers) {
      u.passwordHash = newPasswordHash;
      await u.save();
      console.log(`Reset password for admin ${u.email} -> ${newPassword}`);
    }
  }

  await mongoose.disconnect();
  console.log("Password reset completed successfully!");
}

main().catch((err) => {
  console.error("Error resetting admin password:", err);
  process.exit(1);
});
