"use client";

// 要望登録画面。入力をローカルstateで保持し、送信時にAPIへPOSTする。
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "../../components/AppHeader";

export default function RequestNewPage() {
  // クライアント遷移（push/refresh）を使うためのRouter。
  const router = useRouter();
  // フォーム入力をそれぞれstate管理する。
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("設備");
  const [summary, setSummary] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 空送信と二重送信を防ぐ。
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !category.trim() || !summary.trim() || isSubmitting) return;

    setIsSubmitting(true);
    // JSONで登録APIへ送信する（Server ActionではなくRoute Handler経由）。
    const response = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        category: category.trim(),
        summary: summary.trim(),
      }),
    });
    setIsSubmitting(false);
    // 入力不備などでAPIが失敗した場合は画面に残す。
    if (!response.ok) return;
    // 登録成功後は一覧へ戻し、最新一覧を再取得させる。
    router.push("/");
    router.refresh();
  };

  return (
    <div className="request-board">
      <AppHeader activeMenu="register" />
      <main className="board-main">
        <div className="detail-header">
          <h1 className="detail-title">要望登録</h1>
          <Link className="secondary-link" href="/">
            一覧へ戻る
          </Link>
        </div>
        <div className="form-shell">
          <form className="form-card" onSubmit={handleSubmit}>
            <div className="form-row">
              <label className="form-label" htmlFor="title">
                件名
              </label>
              <input
                className="form-input"
                id="title"
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            <div className="form-row">
              <label className="form-label" htmlFor="category">
                カテゴリ
              </label>
              <select
                className="form-select"
                id="category"
                name="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="設備">設備</option>
                <option value="申請">申請</option>
                <option value="改善">改善</option>
              </select>
            </div>
            <div className="form-row">
              <label className="form-label" htmlFor="summary">
                内容
              </label>
              <textarea
                className="form-textarea"
                id="summary"
                name="summary"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
              />
            </div>
            <div className="form-actions">
              <Link className="secondary-link" href="/">
                キャンセル
              </Link>
              <button className="submit-button" type="submit" disabled={isSubmitting}>
                登録する
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
