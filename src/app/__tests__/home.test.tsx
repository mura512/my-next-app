// Home画面の結合テスト。Next.jsのURLクエリとfetchをモックして、UIのリンク導線だけを検証する。
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "../page";

const useSearchParams = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => useSearchParams(),
}));

beforeEach(() => {
  // 各テストケースでURLクエリ状態を独立させる。
  vi.restoreAllMocks();
  useSearchParams.mockReset();
  useSearchParams.mockReturnValue(new URLSearchParams());
});

describe("Home", () => {
  it("links request cards to detail pages", async () => {
    // 一覧画面はAPI応答を直接描画するため、fetchをモックする。
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          { id: 101, title: "件名A", summary: "内容A", category: "設備", status: "open" },
          { id: 102, title: "件名B", summary: "内容B", category: "申請", status: "open" },
          { id: 103, title: "件名C", summary: "内容C", category: "改善", status: "closed" },
        ],
      }),
    );
    render(<Home />);
    // 非同期描画の完了待ち（fetch -> setState -> 再描画）。
    await waitFor(() => expect(screen.getAllByRole("link", { name: /件名/ })).toHaveLength(3));
    const links = screen.getAllByRole("link", { name: /件名/ });
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute("href", "/details/101");
    expect(links[1]).toHaveAttribute("href", "/details/102");
    expect(links[2]).toHaveAttribute("href", "/details/103");
  }, 10000);

  it("links to the request creation page", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal(
      "fetch",
      fetchMock,
    );
    render(<Home />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/requests"));
    // 要望登録はハンバーガーメニュー展開後に表示される。
    fireEvent.click(screen.getByRole("button", { name: "メニュー" }));
    expect(screen.getByRole("link", { name: "要望登録" })).toHaveAttribute(
      "href",
      "/details/regist",
    );
  });

  it("shows admin mode launch button", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal(
      "fetch",
      fetchMock,
    );
    render(<Home />);
    // API呼び出し完了後に管理者モード導線を確認する。
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/requests"));
    expect(screen.getByRole("link", { name: "管理者モードで起動" })).toHaveAttribute(
      "href",
      "/?admin=1",
    );
  });

  it("keeps admin query in detail links when admin mode", async () => {
    // URLクエリで管理者モードを疑似的に有効化する。
    useSearchParams.mockReturnValue(new URLSearchParams("admin=1"));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          { id: 101, title: "件名A", summary: "内容A", category: "設備", status: "open" },
        ],
      }),
    );
    render(<Home />);
    await waitFor(() => expect(screen.getByRole("link", { name: /件名A/ })).toBeInTheDocument());
    expect(screen.getByRole("link", { name: /件名A/ })).toHaveAttribute(
      "href",
      "/details/101?admin=1",
    );
  });
});
