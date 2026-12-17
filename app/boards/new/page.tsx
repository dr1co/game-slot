import Link from "next/link";
import { CreateBoardForm } from "../../../features/boards/components/CreateBoardForm";

export default function NewBoardPage() {
  return <main className="shell narrow page-space">
    <Link className="back-link" href="/">&#8592; Back to home</Link>
    <div className="page-intro"><p className="eyebrow">01 / LET&apos;S GET STARTED</p><h1>Make some space<br /><span className="accent-text">for good games.</span></h1><p>Give your collection a name. Your friends will take it from there.</p></div>
    <CreateBoardForm />
  </main>;
}
