// Vitest共通設定。DOMマッチャ追加とPrismaモックをテスト全体で有効化する。
import "@testing-library/jest-dom";
import { vi } from "vitest";

vi.mock("../app/lib/prisma", () => ({
  // ユニットテストでは実DBに触れないよう、Prismaを丸ごと差し替える。
  prisma: {
    request: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));
