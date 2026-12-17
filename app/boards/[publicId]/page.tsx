import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { BoardCover } from "../../../features/boards/components/BoardCover";
import { ShareBoard } from "../../../features/boards/components/ShareBoard";
import { getBoardWithPicks } from "../../../server/db/boards";

export const metadata = { title: "Your board | GameSlot", robots: { index: false, follow: false } };

async function BoardContent({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  await connection();
  let board;
  try {
    board = await getBoardWithPicks(publicId);
  } catch {
    return <div className="empty-page"><p className="eyebrow">A LITTLE GLITCH</p><h1>We couldn&apos;t load this board.</h1><p>Please refresh and try again.</p><Link href="/" className="button button-secondary">Back to home</Link></div>;
  }
  if (!board) return <div className="empty-page"><p className="eyebrow">BOARD UNAVAILABLE</p><h1>Looks like this board is in another castle.</h1><p>Check your link. This board may have expired.</p><Link href="/" className="button button-secondary">Back to home</Link></div>;

  const bySlot = new Map(board.picks.map((pick) => [pick.slotIndex, pick]));
  const count = board.picks.length;
  const expiry = new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(board.expiresAt);

  return <>
    <div className="board-heading"><div><p className="eyebrow">&#10035; YOUR GAME BOARD</p><h1>{board.title}</h1>{board.description && <p className="board-description">{board.description}</p>}</div><div className="board-actions"><ShareBoard />{board.picks.length < board.capacity && <Link className="button button-primary" href={`/boards/${publicId}/pick`}>Fill a slot <span aria-hidden="true">&#8594;</span></Link>}</div></div>
    <div className="board-meta"><div><span className="counter">{String(count).padStart(2, "0")} / {board.capacity}</span><span> slots filled</span></div><span>Expires {expiry} UTC</span></div>
    {count === board.capacity && <div className="complete-notice">&#10035; Collection complete! All slots filled.</div>}
    <div className="board-grid">{Array.from({ length: board.capacity }, (_, index) => {
      const pick = bySlot.get(index);
      return pick ? <article key={index} className="pick-card"><div className="pick-cover"><BoardCover src={pick.coverUrl} /><span className="slot-label">{String(index + 1).padStart(2, "0")}</span></div><div className="pick-details"><h2>{pick.title}</h2><p>Picked by {pick.nickname}</p>{pick.note && <p className="pick-note">{pick.note}</p>}</div></article>
        : <div key={index} className="empty-slot"><span className="slot-number">{String(index + 1).padStart(2, "0")}</span><div><span className="slot-icon" aria-hidden="true">&#43;</span><strong>Empty Slot</strong><small>Adventure pending.</small></div></div>;
    })}</div>
    <p className="attribution">Game data provided by <a href="https://www.igdb.com/" target="_blank" rel="noreferrer">IGDB</a>.</p>
  </>;
}

export default async function BoardPage({ params }: { params: Promise<{ publicId: string }> }) {
  return <main className="shell page-space"><Link className="back-link" href="/">&#8592; Back to home</Link><Suspense fallback={<p className="loading">Loading your next adventure...</p>}><BoardContent params={params} /></Suspense></main>;
}
