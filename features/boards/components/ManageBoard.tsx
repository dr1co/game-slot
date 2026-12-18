"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation clears private state. */
import { useEffect, useState } from "react";
import { loadManagedBoard } from "../../../app/manage/[publicId]/actions";
import { RemovePickForm } from "./RemovePickForm";

type BoardState = Awaited<ReturnType<typeof loadManagedBoard>>;

export function ManageBoard({ publicId }: { publicId: string }) {
  const [token, setToken] = useState("");
  const [board, setBoard] = useState<BoardState | null>(null);

  useEffect(() => {
    let active = true;
    let requestId = 0;
    function load() {
      const current = ++requestId;
      const secret = window.location.hash.slice(1);
      if (!/^[A-Za-z0-9_-]{43}$/.test(secret)) {
        setToken("");
        setBoard({ status: "unavailable" });
        return;
      }
      setToken(secret);
      setBoard(null);
      void loadManagedBoard(publicId, secret).then((result) => {
        if (active && current === requestId) setBoard(result);
      }).catch(() => {
        if (active && current === requestId) setBoard({ status: "error" });
      });
    }
    window.addEventListener("hashchange", load);
    queueMicrotask(() => { if (active) load(); });
    return () => { active = false; window.removeEventListener("hashchange", load); };
  }, [publicId]);

  if (!board) return <p className="loading">Loading board...</p>;
  if (board.status === "error") return <div className="empty-page"><h1>Unable to load this board.</h1><p>Please try again.</p></div>;
  if (board.status !== "success") return <div className="empty-page"><h1>Management link unavailable.</h1><p>Check your link. The board may have expired.</p><a href="/">Back to home</a></div>;

  return <>
    <a className="back-link" href={`/boards/${publicId}`}>&#8592; Back to public board</a>
    <div className="page-intro"><p className="eyebrow">PRIVATE MANAGEMENT</p><h1>Manage your board.</h1><p>Remove a pick to open its slot again. Keep this link private.</p></div>
    <section className="form-card"><h2 className="manage-heading">{board.title}</h2>
      {board.picks.length === 0 ? <p>No picks yet. Share your board to get started.</p> :
        <ul className="manage-list">{[...board.picks].sort((a, b) => a.slotIndex - b.slotIndex).map((pick) => <li key={pick.id}>
          <div><strong>{pick.title}</strong><p>Picked by {pick.nickname}</p></div>
          <RemovePickForm publicId={publicId} token={token} pickId={pick.id} title={pick.title} />
        </li>)}</ul>}
    </section>
  </>;
}
