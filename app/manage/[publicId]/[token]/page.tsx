/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation clears the private route state. */
import { Suspense } from "react";
import { connection } from "next/server";
import { RemovePickForm } from "../../../../features/boards/components/RemovePickForm";
import { getManagedBoard } from "../../../../server/db/management";

export const metadata = { title: "Manage board | GameSlot", robots: { index: false, follow: false }, referrer: "no-referrer" };

async function ManagementContent({ params }: { params: Promise<{ publicId: string; token: string }> }) {
  const { publicId, token } = await params;
  await connection();
  let board;
  try { board = await getManagedBoard(publicId, token); } catch {
    return <div className="empty-page"><h1>Unable to load this board.</h1><p>Please try again.</p></div>;
  }
  if (!board) return <div className="empty-page"><h1>Management link unavailable.</h1><p>Check your link. The board may have expired.</p><a href="/">Back to home</a></div>;
  return <>
    <a className="back-link" href={`/boards/${publicId}`}>&#8592; Back to public board</a>
    <div className="page-intro"><p className="eyebrow">PRIVATE MANAGEMENT</p><h1>Manage your board.</h1><p>Remove a pick to open its slot again. Keep this link private.</p></div>
    <section className="form-card"><h2 className="manage-heading">{board.title}</h2>
      {board.picks.length === 0 ? <p>No picks yet. Share your board to get started.</p> :
        <ul className="manage-list">{board.picks.sort((a, b) => a.slotIndex - b.slotIndex).map((pick) => <li key={pick.id}>
          <div><strong>{pick.title}</strong><p>Picked by {pick.nickname}</p></div>
          <RemovePickForm publicId={publicId} token={token} pickId={pick.id} title={pick.title} />
        </li>)}</ul>}
    </section>
  </>;
}

export default function ManagementPage({ params }: { params: Promise<{ publicId: string; token: string }> }) {
  return <main className="shell narrow page-space"><Suspense fallback={<p className="loading">Loading board...</p>}><ManagementContent params={params} /></Suspense></main>;
}
