"use server";

// Server Action群。フォーム入力を受けてユースケースを実行し、画面再検証/遷移を制御する。
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createReply,
  createRequest,
  getRequestStatus,
  updateRequestStatus,
} from "./requests";

export async function submitRequest(formData: FormData) {
  // Server Action経由でも入力値はtrimして検証する。
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();

  if (!title || !category || !summary) {
    // 呼び出し側でメッセージ分岐しやすいよう固定エラーコードを返す。
    return { ok: false, error: "missing-fields" };
  }

  // DB反映後に一覧ページのキャッシュを無効化する。
  await createRequest({ title, category, summary });
  revalidatePath("/");
  // Server Actionの完了後に一覧へ遷移させる。
  redirect("/");
}

export async function submitReply(formData: FormData) {
  const requestId = Number(formData.get("requestId") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const normalizedStatus =
    status === "closed" || status === "open" || status === "rejected" ? status : "";

  if (Number.isNaN(requestId) || !message || !normalizedStatus) {
    return { ok: false, error: "missing-fields" };
  }

  // 詳細画面側の制御に加えて、サーバー側でも状態遷移をガードする。
  const currentStatus = await getRequestStatus(requestId);
  if (currentStatus !== "open") {
    return { ok: false, error: "status-locked" };
  }

  await createReply({ requestId, message });
  await updateRequestStatus({ requestId, status: normalizedStatus });
  // 詳細ページの再評価と管理者モードURLへの遷移をまとめて実行。
  revalidatePath(`/details/${requestId}`);
  redirect(`/details/${requestId}?admin=1`);
}
