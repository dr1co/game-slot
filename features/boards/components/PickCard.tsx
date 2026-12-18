"use client";

import { useId, useState } from "react";
import { BoardCover } from "./BoardCover";

type PickCardProps = {
  slotIndex: number;
  title: string;
  nickname: string;
  note: string | null;
  coverUrl: string | null;
};

export function PickCard({ slotIndex, title, nickname, note, coverUrl }: PickCardProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const noteId = useId();

  return (
    <article className={`pick-card${noteOpen ? " note-open" : ""}`}>
      <div className="pick-cover">
        <BoardCover src={coverUrl} />
        <span className="slot-label">{String(slotIndex + 1).padStart(2, "0")}</span>
        {note && <div id={noteId} className="pick-note-overlay"><p>{note}</p></div>}
      </div>
      <div className="pick-details">
        <h2 title={title}>{title}</h2>
        <p title={`Picked by ${nickname}`}>Picked by {nickname}</p>
        {note && (
          <button type="button" className="pick-note-toggle" aria-expanded={noteOpen} aria-controls={noteId} onClick={() => setNoteOpen((open) => !open)}>
            {noteOpen ? "Hide note" : "View note"}
          </button>
        )}
      </div>
    </article>
  );
}
