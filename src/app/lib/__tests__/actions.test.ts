// Server Actionの単体テスト。外部依存（DB/redirect/revalidate）をモックし、分岐だけを検証する。
import { beforeEach, describe, expect, it, vi } from "vitest";
import { submitReply, submitRequest } from "../actions";

const createRequest = vi.fn();
const createReply = vi.fn();
const updateRequestStatus = vi.fn();
const getRequestStatus = vi.fn();
const revalidatePath = vi.fn();
const redirect = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirect(...args),
}));

vi.mock("../requests", () => ({
  createRequest: (...args: unknown[]) => createRequest(...args),
  createReply: (...args: unknown[]) => createReply(...args),
  getRequestStatus: (...args: unknown[]) => getRequestStatus(...args),
  updateRequestStatus: (...args: unknown[]) => updateRequestStatus(...args),
}));

beforeEach(() => {
  // 依存モックの呼び出し履歴をケース間で共有しない。
  createRequest.mockReset();
  createReply.mockReset();
  getRequestStatus.mockReset();
  updateRequestStatus.mockReset();
  revalidatePath.mockReset();
  redirect.mockReset();
});

describe("submitRequest", () => {
  it("returns error when required fields are missing", async () => {
    // title空のFormDataを渡し、バリデーションエラーを期待する。
    const formData = new FormData();
    formData.set("title", "");
    const result = await submitRequest(formData);
    expect(result).toEqual({ ok: false, error: "missing-fields" });
    expect(createRequest).not.toHaveBeenCalled();
  });

  it("creates request and revalidates path", async () => {
    // 正常系: 登録 -> 再検証 -> リダイレクトの順を確認する。
    createRequest.mockResolvedValue({ id: 1 });
    const formData = new FormData();
    formData.set("title", "件名");
    formData.set("category", "設備");
    formData.set("summary", "内容");
    await submitRequest(formData);
    expect(createRequest).toHaveBeenCalledWith({
      title: "件名",
      category: "設備",
      summary: "内容",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("creates reply and redirects to admin detail page", async () => {
    // 返信時は現status=openのときのみ処理される。
    createReply.mockResolvedValue({ id: 1 });
    getRequestStatus.mockResolvedValue("open");
    const formData = new FormData();
    formData.set("requestId", "12");
    formData.set("message", "対応します");
    formData.set("status", "rejected");
    await submitReply(formData);
    // 返信とステータス更新の両方が実行されることを確認する。
    expect(createReply).toHaveBeenCalledWith({
      requestId: 12,
      message: "対応します",
    });
    expect(updateRequestStatus).toHaveBeenCalledWith({
      requestId: 12,
      status: "rejected",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/details/12");
    expect(redirect).toHaveBeenCalledWith("/details/12?admin=1");
  });

  it("does not create reply when current status is locked", async () => {
    // closedはロック状態として扱い、更新処理は走らない。
    getRequestStatus.mockResolvedValue("closed");
    const formData = new FormData();
    formData.set("requestId", "12");
    formData.set("message", "対応します");
    formData.set("status", "rejected");
    const result = await submitReply(formData);
    expect(result).toEqual({ ok: false, error: "status-locked" });
    expect(createReply).not.toHaveBeenCalled();
    expect(updateRequestStatus).not.toHaveBeenCalled();
  });
});
