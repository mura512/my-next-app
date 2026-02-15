// /api/requests/:id/replies のPOST。返信登録とステータス更新を1つのトランザクション境界として扱う。
import { NextResponse } from "next/server";
import {
  createReply,
  getRequestStatus,
  updateRequestStatus,
} from "../../../../lib/requests";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const requestId = Number(rawId);
  if (Number.isNaN(requestId)) {
    return NextResponse.json({ ok: false, error: "invalid-id" }, { status: 400 });
  }

  // 受け取り値を正規化し、許可ステータス以外は弾く。
  const body = (await request.json()) as { message?: string; status?: string };
  const message = String(body.message ?? "").trim();
  const status = String(body.status ?? "").trim();
  const normalizedStatus =
    status === "open" || status === "closed" || status === "rejected"
      ? status
      : "";

  // 必須項目チェック。message/statusのどちらか欠けても400。
  if (!message || !normalizedStatus) {
    return NextResponse.json(
      { ok: false, error: "missing-fields" },
      { status: 400 },
    );
  }

  const currentStatus = await getRequestStatus(requestId);
  // 完了・却下後の返信追記を防ぐため、openのみ許可する。
  if (currentStatus !== "open") {
    return NextResponse.json({ ok: false, error: "status-locked" }, { status: 409 });
  }

  await createReply({ requestId, message });
  // 返信時に同時に最新ステータスへ更新する仕様。
  await updateRequestStatus({ requestId, status: normalizedStatus });

  return NextResponse.json({ ok: true });
}
