import { Suspense } from "react";
import { ManageBoard } from "../../../features/boards/components/ManageBoard";

export const metadata = { title: "Manage board | GameSlot", robots: { index: false, follow: false }, referrer: "no-referrer" };

async function Content({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  return <ManageBoard publicId={publicId} />;
}

export default function ManagementPage({ params }: { params: Promise<{ publicId: string }> }) {
  return <main className="shell narrow page-space"><Suspense fallback={<p className="loading">Loading board...</p>}><Content params={params} /></Suspense></main>;
}
