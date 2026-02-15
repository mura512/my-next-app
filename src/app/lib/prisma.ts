// PrismaClientの初期化。開発時のホットリロードで多重生成されないようglobalを利用する。
import { PrismaClient } from "@prisma/client";
import path from "path";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const projectRoot = process.cwd();
const databaseUrl =
  // file:./ 形式を実行時のカレントディレクトリに依存しない絶対パスへ補正する。
  process.env.DATABASE_URL?.replace(
    /^file:\.\//,
    `file:${path.join(projectRoot, "")}/`,
  ) ?? `file:${path.join(projectRoot, "dev.db")}`;

// 開発環境は同一プロセス内でPrismaClientを再利用し、接続増殖を防ぐ。
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["error"],
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  });

// production以外ではglobalへ退避して次回import時に再利用する。
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
