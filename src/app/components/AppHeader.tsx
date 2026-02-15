"use client";

// ヘッダーの見た目とハンバーガーメニュー状態を管理する、クライアント専用コンポーネント。
import Link from "next/link";
import { useState } from "react";

type AppHeaderProps = {
  // 将来メニュー自体を隠したい画面向けの拡張ポイント。
  showMenu?: boolean;
  // メニュー項目として要望登録を出すかどうか。
  showRegisterLink?: boolean;
  // 要望登録リンクの遷移先（adminクエリ付きなどを呼び出し側で注入）。
  registerHref?: string;
  // 現在アクティブなメニュー。自己遷移を無効表示するために使う。
  activeMenu?: "register";
};

export function AppHeader({
  showMenu = true,
  showRegisterLink = true,
  registerHref = "/details/regist",
  activeMenu,
}: AppHeaderProps) {
  // ハンバーガーメニュー開閉のローカル状態。
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="board-header">
      <div className="brand-wrap">
        <p className="brand-kicker">Request Hub</p>
        <p className="brand">目安箱</p>
      </div>
      {showMenu && (
        <div className="header-controls">
          {/* クリックで開閉をトグルする。 */}
          <button
            className="menu-button"
            type="button"
            aria-label="メニュー"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((current) => !current)}
          >
            <span />
            <span />
            <span />
          </button>
          {isMenuOpen && (
            // メニュー本体。項目が増えてもul/liで拡張しやすい構造にしている。
            <nav className="header-menu" aria-label="ヘッダーメニュー">
              <ul className="header-menu-list">
                {showRegisterLink && (
                  <li>
                    {/* 現在画面への項目は表示のみ行い、誤タップを防ぐ。 */}
                    {activeMenu === "register" ? (
                      <span className="header-menu-link is-disabled" aria-disabled="true">
                        要望登録
                      </span>
                    ) : (
                      <Link
                        className="header-menu-link"
                        href={registerHref}
                        onClick={() => setIsMenuOpen(false)}
                      >
                        要望登録
                      </Link>
                    )}
                  </li>
                )}
              </ul>
            </nav>
          )}
        </div>
      )}
    </header>
  );
}
