"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { submitPickAction, type PickState } from "../../../app/boards/[publicId]/pick/actions";
import { GameSelector } from "../../catalog/GameSelector";
import type { Game } from "../../catalog/types";

const initialState: PickState = { status: "idle", message: "" };

export function PickForm({ publicId }: { publicId: string }) {
  const [game, setGame] = useState<Game | null>(null);
  const [nickname, setNickname] = useState("");
  const [note, setNote] = useState("");
  const [state, action, pending] = useActionState(submitPickAction.bind(null, publicId), initialState);

  if (state.status === "success") return <section className="form-card success-card">
    <p className="eyebrow">PICK SAVED</p><h1>Slot filled. Nice pick!</h1>
    <p>Your game is on the board.</p>
    <Link className="button button-primary" href={`/boards/${publicId}`}>View board <span aria-hidden="true">&#8594;</span></Link>
  </section>;

  return <form action={action} className="form-card">
    <div className="field"><label htmlFor="nickname">Your nickname</label><input id="nickname" name="nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} maxLength={40} required autoComplete="nickname" /></div>
    <GameSelector selectedGame={game} onSelect={setGame} />
    <input type="hidden" name="gameId" value={game?.id ?? ""} />
    <div className="field"><label htmlFor="note">A note <span className="optional">optional</span></label><textarea id="note" name="note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={280} rows={3} placeholder="Why should they play it?" /></div>
    <p className="help-text">Your nickname and note will be visible to anyone with the board link. Avoid real names and sensitive information.</p>
    <p role="alert" className="form-error">{state.status === "error" ? state.message : ""}</p>
    <button className="button button-primary" type="submit" disabled={pending || !game}>{pending ? "Saving your pick..." : "Submit your pick"} <span aria-hidden="true">&#8594;</span></button>
  </form>;
}
