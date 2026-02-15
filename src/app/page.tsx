"use client";

// 一覧画面。初回表示時にAPIから要望一覧を取得し、カードリンクを描画する。
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "./components/AppHeader";

type RequestSummary = {
  id: number;
  title: string;
  summary: string;
  category: string;
  status: string;
};

export default function Home() {
  // URLクエリを読むためのHook。例: /?admin=1
  const searchParams = useSearchParams();
  // 管理者モードかどうかをURLから判定する。
  const isAdmin = searchParams.get("admin") === "1";
  // APIから取得した要望一覧を保持するstate。
  const [requests, setRequests] = useState<RequestSummary[]>([]);

  useEffect(() => {
    // 非同期処理の完了前にアンマウントされた場合、setStateを抑止する。
    let mounted = true;
    // 一覧APIを呼んでstateへ反映する処理。
    const run = async () => {
      const response = await fetch("/api/requests");
      // HTTPエラー時は画面側で静かに表示継続する（今回はエラーバナー未実装）。
      if (!response.ok) return;
      const data = (await response.json()) as RequestSummary[];
      if (mounted) setRequests(data);
    };
    void run();
    return () => {
      mounted = false;
    };
  }, []);

  // バッジ表示用: open件数だけを派生計算する。
  const openCount = useMemo(
    () => requests.filter((request) => request.status === "open").length,
    [requests],
  );

  // 管理者モード遷移時は登録画面にもクエリを引き継ぐ。
  const registerHref = isAdmin ? "/details/regist?admin=1" : "/details/regist";

  return (
    <div className="request-board">
      <AppHeader registerHref={registerHref} />
      <main className="board-main">
        <div className="title-row">
          <h1 className="board-title">要望</h1>
          <div className="title-actions">
            <p className="title-meta">未対応 {openCount}件</p>
            {!isAdmin && (
              <Link className="secondary-link" href="/?admin=1">
                管理者モードで起動
              </Link>
            )}
          </div>
        </div>
        <ul className="request-list" aria-label="要望一覧">
          {requests.map((request) => (
            // 各カードは詳細画面への遷移リンク。管理者モード中はクエリを維持する。
            <li className="request-card" key={request.id}>
              <p className="request-tag">カテゴリ: {request.category}</p>
              <Link
                className="request-link"
                href={
                  isAdmin ? `/details/${request.id}?admin=1` : `/details/${request.id}`
                }
              >
                <p className="request-subject">{request.title}</p>
                <p className="request-excerpt">{request.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
