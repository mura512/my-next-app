// 要望登録画面の表示テスト。フォーム要素とヘッダーメニューの無効項目を確認する。
import { fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import RequestNewPage from "../regist/page";

vi.mock("next/navigation", () => ({
  // 登録画面はルーターAPIを使うため、App Router文脈をモックする。
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("Request new page", () => {
  it("shows form fields", () => {
    // Given: 登録画面を表示
    render(<RequestNewPage />);
    // Then: 登録に必要な入力部品が揃っている
    expect(screen.getByRole("heading", { name: "要望登録" })).toBeInTheDocument();
    expect(screen.getByLabelText("件名")).toBeInTheDocument();
    expect(screen.getByLabelText("カテゴリ")).toBeInTheDocument();
    expect(screen.getByLabelText("内容")).toBeInTheDocument();
  });

  it("shows disabled register menu item on register page", () => {
    render(<RequestNewPage />);
    // When: ハンバーガーメニューを開く
    fireEvent.click(screen.getByRole("button", { name: "メニュー" }));
    const menu = screen.getByRole("navigation", { name: "ヘッダーメニュー" });
    // Then: 自己遷移項目は無効状態で表示される
    expect(within(menu).getByText("要望登録")).toHaveAttribute("aria-disabled", "true");
  });
});
