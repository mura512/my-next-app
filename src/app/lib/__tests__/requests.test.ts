// データアクセス層の単体テスト。Prisma呼び出しのクエリ条件が期待どおりかを確認する。
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../prisma";
import { createRequest, getRequestDetail, listRequests } from "../requests";

type PrismaRequest = {
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
};

const prismaRequest = (prisma as unknown as { request: PrismaRequest }).request;

beforeEach(() => {
  // DBアクセスモックはケースごとに独立させる。
  prismaRequest.findMany.mockReset();
  prismaRequest.findUnique.mockReset();
  prismaRequest.create.mockReset();
});

describe("requests data access", () => {
  it("lists requests in desc order", async () => {
    // listRequestsがorderBy/selectを意図通り渡すことを検証する。
    const rows = [
      { id: 2, title: "B", summary: "b", category: "申請", status: "open" },
    ];
    prismaRequest.findMany.mockResolvedValue(rows);
    await expect(listRequests()).resolves.toEqual(rows);
    expect(prismaRequest.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        summary: true,
        category: true,
        status: true,
      },
    });
  });

  it("gets request detail with replies", async () => {
    // 詳細取得時は返信の並び順も含めてクエリ条件を確認する。
    const row = {
      id: 1,
      title: "A",
      summary: "a",
      category: "設備",
      status: "open",
      replies: [{ id: 9, message: "ok", createdAt: new Date() }],
    };
    prismaRequest.findUnique.mockResolvedValue(row);
    await expect(getRequestDetail(1)).resolves.toEqual(row);
    expect(prismaRequest.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
      select: {
        id: true,
        title: true,
        summary: true,
        category: true,
        status: true,
        replies: {
          orderBy: { createdAt: "desc" },
          select: { id: true, message: true, createdAt: true },
        },
      },
    });
  });

  it("creates request with open status", async () => {
    // 作成時の初期statusがopen固定であることを検証する。
    const row = { id: 1 };
    prismaRequest.create.mockResolvedValue(row);
    await expect(
      createRequest({ title: "A", summary: "a", category: "設備" }),
    ).resolves.toEqual(row);
    expect(prismaRequest.create).toHaveBeenCalledWith({
      data: {
        title: "A",
        summary: "a",
        category: "設備",
        status: "open",
      },
    });
  });
});
