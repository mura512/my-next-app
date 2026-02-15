// 要望/返信のデータアクセス層。UIやAPIから直接Prismaを触らないための境界として使う。
import { prisma } from "./prisma";

export type RequestSummary = {
  id: number;
  title: string;
  summary: string;
  category: string;
  status: string;
};

export type RequestDetail = RequestSummary & {
  replies: {
    id: number;
    message: string;
    createdAt: Date;
  }[];
};

export async function getRequestStatus(id: number): Promise<string | null> {
  // ステータスだけ欲しいのでselectを最小化してI/O量を抑える。
  const row = await prisma.request.findUnique({
    where: { id },
    select: { status: true },
  });
  return row?.status ?? null;
}

export async function listRequests(): Promise<RequestSummary[]> {
  // 新しい要望を上に出すため、createdAt降順で固定する。
  return prisma.request.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      summary: true,
      category: true,
      status: true,
    },
  });
}

export async function getRequestDetail(id: number): Promise<RequestDetail | null> {
  // 返信は直近から確認できるよう降順で取得する。
  return prisma.request.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      summary: true,
      category: true,
      status: true,
      replies: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          message: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function createRequest(input: {
  title: string;
  summary: string;
  category: string;
}) {
  // 新規要望は常にopenから開始する。
  return prisma.request.create({
    data: {
      title: input.title,
      summary: input.summary,
      category: input.category,
      status: "open",
    },
  });
}

export async function createReply(input: { requestId: number; message: string }) {
  // 返信はRequestとの外部キー(requestId)で紐づけて登録する。
  return prisma.reply.create({
    data: {
      requestId: input.requestId,
      message: input.message,
    },
  });
}

export async function updateRequestStatus(input: {
  requestId: number;
  status: "open" | "closed" | "rejected";
}) {
  // 主キー指定で単一レコードを更新する。
  return prisma.request.update({
    where: { id: input.requestId },
    data: { status: input.status },
  });
}
