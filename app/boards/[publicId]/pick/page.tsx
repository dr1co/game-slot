import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PickForm } from "../../../../features/boards/components/PickForm";
import { getBoardWithPicks } from "../../../../server/db/boards";

export const metadata = { title: "Fill a slot | GameSlot", robots: { index: false, follow: false } };

async function PickContent({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  await connection();
  let board;
  try { board = await getBoardWithPicks(publicId); } catch {
    return <p role="alert">We could not load the board. Please try again.</p>;
  }
  if (!board) return <div className="empty-page"><h1>Board unavailable.</h1><p>Check your link. This board may have expired.</p><Link href="/">Back to home</Link></div>;
  if (board.picks.length >= board.capacity) return <div className="empty-page"><h1>Collection complete!</h1><p>All slots are filled.</p><Link className="button button-secondary" href={`/boards/${publicId}`}>View board</Link></div>;
  return <><Link className="back-link" href={`/boards/${publicId}`}>&#8592; Back to board</Link>
    <div className="page-intro"><p className="eyebrow">A LITTLE RECOMMENDATION</p><h1>Fill a slot.</h1><p>Choose a game for {board.title}.</p></div><PickForm publicId={publicId} /></>;
}

export default function PickPage({ params }: { params: Promise<{ publicId: string }> }) {
  return <main className="shell narrow page-space"><Suspense fallback={<p className="loading">Loading board...</p>}><PickContent params={params} /></Suspense></main>;
}
