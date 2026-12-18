"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import type { Game } from "./types";
import styles from "./game-selector.module.css";

type Props = {
  selectedGame: Game | null;
  onSelect: (game: Game | null) => void;
};

function Cover({ game }: { game: Game }) {
  const [failed, setFailed] = useState(false);
  if (!game.coverUrl || failed) return <span className={styles.placeholder} aria-hidden="true">&#9635;</span>;
  // IGDB URLs are normalized to its image host on the server.
  return <Image src={game.coverUrl} alt="" width={40} height={60} unoptimized className={styles.cover} onError={() => setFailed(true)} />;
}

export function GameSelector({ selectedGame, onSelect }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error" | "busy">("idle");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState("loading");
      try {
        const response = await fetch("/api/catalog/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: text }), signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.status === 429) { setState("busy"); return; }
        if (!response.ok) { setState("error"); return; }
        const data = await response.json();
        if (!controller.signal.aborted) { setGames(data.games); setState("ready"); }
      } catch {
        if (!controller.signal.aborted) setState("error");
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, retry]);

  function changeQuery(value: string) {
    setQuery(value);
    setGames([]);
    setState("idle");
    onSelect(null);
  }

  return (
    <div className={styles.selector}>
      <label htmlFor={id}>Find a game</label>
      <input id={id} value={query} maxLength={100} onChange={(event) => changeQuery(event.target.value)} autoComplete="off" aria-describedby={`${id}-status`} />
      {selectedGame && (
        <div className={styles.selected} role="group" aria-label="Selected game">
          <Cover key={selectedGame.coverUrl ?? "missing"} game={selectedGame} />
          <span className={styles.selectedTitle}>{selectedGame.title}</span>
          <button type="button" className={styles.changeButton} onClick={() => onSelect(null)}>Change game</button>
        </div>
      )}
      <p id={`${id}-status`} role="status" aria-live="polite">
        {selectedGame ? `Selected: ${selectedGame.title}` :
          query.trim().length < 2 ? "Enter at least two characters." :
          state === "loading" ? "Searching for games..." :
          state === "busy" ? "Search is busy. Please try again." :
          state === "error" ? "Game search is unavailable. Please try again." :
          state === "ready" && games.length === 0 ? "No games found. Try another title." : ""}
      </p>
      {!selectedGame && (state === "error" || state === "busy") && <button type="button" onClick={() => setRetry((count) => count + 1)}>Try again</button>}
      {!selectedGame && state === "ready" && games.length > 0 && (
        <fieldset>
          <legend>Select a game</legend>
          <ul className={styles.results}>
            {games.map((game) => (
              <li key={game.id}>
                <label className={styles.result}>
                  <input type="radio" name={`${id}-game`} checked={false} onChange={() => onSelect(game)} />
                  <Cover key={game.coverUrl ?? "missing"} game={game} />
                  <span>{game.title}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      <p>Game data provided by <a href="https://www.igdb.com/" target="_blank" rel="noreferrer">IGDB</a>.</p>
    </div>
  );
}
