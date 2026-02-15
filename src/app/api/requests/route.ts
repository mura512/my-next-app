// /api/requests のGET/POST。一覧取得と新規登録のエントリーポイント。
import { NextResponse } from "next/server";
import { createRequest, listRequests } from "../../lib/requests";

export async function GET() {
  // 一覧はUIでそのまま利用するため、整形せず返す。
  const requests = await listRequests();
  return NextResponse.json(requests);
}

export async function POST(request: Request) {
  // request.json()は任意形なので、まず受け取り型を緩く定義する。
  const body = (await request.json()) as {
    title?: string;
    summary?: string;
    category?: string;
  };
  // DB保存前にtrimして、空白だけの入力を除外する。
  const title = String(body.title ?? "").trim();
  const summary = String(body.summary ?? "").trim();
  const category = String(body.category ?? "").trim();

  if (!title || !summary || !category) {
    // フロント側で入力漏れを扱えるよう、理由を固定値で返す。
    return NextResponse.json(
      { ok: false, error: "missing-fields" },
      { status: 400 },
    );
  }

  // createRequestはRepository層（lib/requests.ts）へ委譲する。
  const created = await createRequest({ title, summary, category });
  // RESTらしく作成時は201を返す。
  return NextResponse.json(created, { status: 201 });
}
