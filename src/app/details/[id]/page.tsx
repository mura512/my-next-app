"use client";

// 要望詳細画面。URLパラメータを使ってAPIからデータ取得し、管理者のみ返信フォームを表示する。
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AppHeader } from "../../components/AppHeader";

type Reply = {
  id: number;
  message: string;
  createdAt: string;
};

type RequestDetail = {
  id: number;
  title: string;
  summary: string;
  category: string;
  status: string;
  replies: Reply[];
};

export default function RequestDetailPage() {
  // Dynamic Routeの[id]を読む。例: /details/12
  const params = useParams<{ id: string }>();
  // URLクエリを読む。例: ?admin=1
  const searchParams = useSearchParams();
  // 画面全体で使う詳細データ本体。
  const [request, setRequest] = useState<RequestDetail | null>(null);
  // 「読み込み中」と「未検出」の表示を分けるためのフラグ。
  const [isLoaded, setIsLoaded] = useState(false);
  // 返信フォームの入力値。
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("open");
  // 返信送信中の二重送信防止フラグ。
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 管理者モード時だけ返信フォームを使えるようにする。
  const isAdmin = searchParams.get("admin") === "1";
  const rawId = params.id;
  // 文字列IDを数値化（DBアクセスに使う）。
  const requestId = Number(rawId);

  // 詳細表示と返信送信後の再描画で同じ取得ロジックを再利用する。
  const loadRequestDetail = useCallback(async () => {
    // URLが不正ならAPIを呼ばずに表示だけ確定させる。
    if (Number.isNaN(requestId)) {
      setIsLoaded(true);
      return;
    }
    // 詳細APIから要望と返信一覧を取得する。
    const response = await fetch(`/api/requests/${requestId}`);
    if (!response.ok) {
      // 404等はデータなしとして描画する。
      setRequest(null);
      setIsLoaded(true);
      return;
    }
    const detail = (await response.json()) as RequestDetail;
    setRequest(detail);
    setStatus(detail.status);
    setIsLoaded(true);
  }, [requestId]);

  useEffect(() => {
    // ルートIDが変わったら再取得する。
    void loadRequestDetail();
  }, [loadRequestDetail]);

  // 返信件数はnull安全に計算する。
  const replyCount = request?.replies.length ?? 0;
  // 管理者かつopen状態のみ返信可能（closed/rejectedは不可）。
  const canReply = isAdmin && request?.status === "open";

  // 戻る先は管理者モードの有無で切り替える。
  const listHref = useMemo(
    () => (isAdmin ? "/?admin=1" : "/"),
    [isAdmin],
  );
  // ヘッダーメニュー内の登録導線もクエリを維持する。
  const registerHref = useMemo(
    () => (isAdmin ? "/details/regist?admin=1" : "/details/regist"),
    [isAdmin],
  );

  const handleReplySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // 前提条件を満たさない場合は送信しない。
    if (!request || !canReply || !message.trim() || isSubmitting) return;

    setIsSubmitting(true);
    // 返信内容とステータスを同時にサーバーへ送る。
    const response = await fetch(`/api/requests/${request.id}/replies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: message.trim(),
        status,
      }),
    });
    setIsSubmitting(false);

    // エラー時は何も更新せず現状維持（通知UIは未実装）。
    if (!response.ok) return;
    // 入力欄をクリアして、サーバー確定後の最新状態を取り直す。
    setMessage("");
    await loadRequestDetail();
  };

  return (
    <div className="request-board">
      <AppHeader registerHref={registerHref} />
      <main className="board-main">
        <div className="detail-header">
          <h1 className="detail-title">要望詳細</h1>
          <Link className="secondary-link" href={listHref}>
            一覧へ戻る
          </Link>
        </div>
        <div className="detail-shell">
          <section className="detail-card" aria-labelledby="request-info">
            <h2 id="request-info">要望内容</h2>
            <div className="detail-grid">
              {/* isLoaded=false は取得中表示、trueでnullなら該当データなし */}
              <p className="detail-label">件名</p>
              <p>{request?.title ?? (isLoaded ? "該当データがありません" : "読み込み中...")}</p>
              <p className="detail-label">カテゴリ</p>
              <p>{request?.category ?? "-"}</p>
              <p className="detail-label">内容</p>
              <p>{request?.summary ?? "-"}</p>
              <p className="detail-label">ステータス</p>
              <p>{request?.status ?? "-"}</p>
            </div>
          </section>
          <section className="detail-card" aria-labelledby="reply-info">
            <div className="detail-header">
              <h2 id="reply-info">返信一覧</h2>
              <p className="title-meta">{replyCount}件</p>
            </div>
            <ul className="reply-list">
              {(request?.replies ?? []).map((reply) => (
                // APIから受け取るcreatedAtはISO文字列なのでDateへ変換して表示。
                <li className="reply-item" key={reply.id}>
                  <p className="reply-meta">
                    {new Date(reply.createdAt).toLocaleString("ja-JP")}
                  </p>
                  <p>{reply.message}</p>
                </li>
              ))}
            </ul>
          </section>
          {canReply && request && (
            <section className="detail-card" aria-labelledby="reply-form">
              <h2 id="reply-form">返信登録</h2>
              <form className="form-shell" onSubmit={handleReplySubmit}>
                <div className="form-row">
                  <label className="form-label" htmlFor="message">
                    返信内容
                  </label>
                  <textarea
                    className="form-textarea"
                    id="message"
                    name="message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    required
                  />
                </div>
                <div className="form-row">
                  <label className="form-label" htmlFor="status">
                    ステータス
                  </label>
                  <select
                    className="form-select"
                    id="status"
                    name="status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                  >
                    <option value="open">未対応</option>
                    <option value="closed">完了</option>
                    <option value="rejected">却下</option>
                  </select>
                </div>
                <div className="form-actions">
                  <button className="submit-button" type="submit" disabled={isSubmitting}>
                    返信する
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
