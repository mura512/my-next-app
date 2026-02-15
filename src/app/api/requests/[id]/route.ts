// /api/requests/:id のGET。詳細画面向けに1件分の要望と返信情報を返す。
import { NextResponse } from "next/server";
import { getRequestDetail } from "../../../lib/requests";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  // Dynamic Routeのidは文字列なので、数値変換してから参照する。
  const { id: rawId } = await context.params;
  const requestId = Number(rawId);
  // NaNはDBクエリ以前の入力エラーとして400を返す。
  if (Number.isNaN(requestId)) {
    return NextResponse.json({ ok: false, error: "invalid-id" }, { status: 400 });
  }

  // 詳細1件の取得。見つからなければ404。
  const detail = await getRequestDetail(requestId);
  if (!detail) {
    return NextResponse.json({ ok: false, error: "not-found" }, { status: 404 });
  }

  return NextResponse.json(detail);
}
