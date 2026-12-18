// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { GameSelector } from "./GameSelector";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows only the chosen game and lets the contributor change it", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
    games: [
      { id: "42", title: "Game", coverUrl: null },
      { id: "43", title: "Another game", coverUrl: null },
    ],
  })));
  function Selector() {
    const [selected, setSelected] = useState<{ id: string; title: string; coverUrl: string | null } | null>(null);
    return <GameSelector selectedGame={selected} onSelect={setSelected} />;
  }
  render(<Selector />);
  fireEvent.change(screen.getByLabelText("Find a game"), { target: { value: "game" } });
  fireEvent.click(await screen.findByRole("radio", { name: "Game" }));
  expect(screen.queryByRole("radio")).toBeNull();
  expect(screen.getByLabelText("Selected game").textContent).toContain("Game");
  expect(screen.getByRole("status").textContent).toBe("Selected: Game");
  fireEvent.click(screen.getByRole("button", { name: "Change game" }));
  expect(screen.getByRole("radio", { name: "Another game" })).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Another game" }));
  fireEvent.change(screen.getByLabelText("Find a game"), { target: { value: "other" } });
  expect(screen.queryByLabelText("Selected game")).toBeNull();
  expect(screen.getByRole("link", { name: "IGDB" })).toBeTruthy();
});

it("offers retry after a rate limit and displays the empty state", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockResolvedValueOnce(Response.json({ games: [] })));
  render(<GameSelector selectedGame={null} onSelect={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Find a game"), { target: { value: "game" } });
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe("No games found. Try another title."));
});
