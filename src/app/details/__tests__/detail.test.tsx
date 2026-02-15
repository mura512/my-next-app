// 詳細画面の結合テスト。params/searchParams/fetchをモックして表示と送信後更新を確認する。
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RequestDetailPage from "../[id]/page";

const useParams = vi.fn();
const useSearchParams = vi.fn();
const useRouter = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => useParams(),
  useSearchParams: () => useSearchParams(),
  useRouter: () => useRouter(),
}));

beforeEach(() => {
  // Dynamic Routeと管理者モードの初期値を毎回リセットする。
  vi.restoreAllMocks();
  useParams.mockReset();
  useSearchParams.mockReset();
  useRouter.mockReset();
  refresh.mockReset();
  useParams.mockReturnValue({ id: "12" });
  useSearchParams.mockReturnValue(new URLSearchParams());
  useRouter.mockReturnValue({ refresh });
});

describe("Request detail page", () => {
  it("shows request detail and replies", async () => {
    // fetch 1回で詳細データが返るケースを作る。
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 12,
          title: "件名",
          summary: "内容の冒頭",
          category: "設備",
          status: "open",
          replies: [
            { id: 1, message: "対応予定を確認中です。", createdAt: new Date().toISOString() },
            { id: 2, message: "必要な備品の手配を開始しました。", createdAt: new Date().toISOString() },
            { id: 3, message: "設置は来週を予定しています。", createdAt: new Date().toISOString() },
          ],
        }),
      }),
    );
    render(<RequestDetailPage />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "要望詳細" })).toBeInTheDocument(),
    );
    expect(screen.getByRole("heading", { name: "返信一覧" })).toBeInTheDocument();
    expect(screen.getByText("open")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  }, 10000);

  it("updates replies immediately after submitting a reply", async () => {
    useSearchParams.mockReturnValue(new URLSearchParams("admin=1"));
    const fetchMock = vi
      .fn()
      // 1回目: 初期詳細取得
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 12,
          title: "件名",
          summary: "内容",
          category: "設備",
          status: "open",
          replies: [],
        }),
      })
      // 2回目: 返信POST
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) })
      // 3回目: 再取得で返信が反映済み
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 12,
          title: "件名",
          summary: "内容",
          category: "設備",
          status: "open",
          replies: [
            { id: 1, message: "返信テスト", createdAt: new Date().toISOString() },
          ],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<RequestDetailPage />);
    // 管理者モードでは返信フォームが描画されるまで待つ。
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "返信登録" })).toBeInTheDocument(),
    );

    // 入力 -> 送信 のユーザー操作を再現する。
    fireEvent.change(screen.getByLabelText("返信内容"), {
      target: { value: "返信テスト" },
    });
    fireEvent.click(screen.getByRole("button", { name: "返信する" }));

    // POST成功後に再取得され、返信一覧へ即反映されることを確認する。
    await waitFor(() => expect(screen.getByText("返信テスト")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/requests/12");
    expect(fetchMock).toHaveBeenCalledWith("/api/requests/12/replies", expect.any(Object));
  });

  it("shows reply form in admin mode", async () => {
    useSearchParams.mockReturnValue(new URLSearchParams("admin=1"));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 12,
          title: "件名",
          summary: "内容",
          category: "設備",
          status: "open",
          replies: [],
        }),
      }),
    );
    render(<RequestDetailPage />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "返信登録" })).toBeInTheDocument(),
    );
    expect(screen.getByRole("heading", { name: "返信登録" })).toBeInTheDocument();
    expect(screen.getByLabelText("ステータス")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "却下" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返信する" })).toBeInTheDocument();
  });

  it("hides reply form when status is closed or rejected", async () => {
    useSearchParams.mockReturnValue(new URLSearchParams("admin=1"));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 12,
          title: "件名",
          summary: "内容",
          category: "設備",
          status: "closed",
          replies: [],
        }),
      }),
    );
    render(<RequestDetailPage />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "要望詳細" })).toBeInTheDocument(),
    );
    expect(screen.queryByRole("heading", { name: "返信登録" })).not.toBeInTheDocument();
  });
});
