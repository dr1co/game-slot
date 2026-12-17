// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GameSelector } from "./GameSelector";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("searches and lets the contributor select a game with a keyboard-accessible radio", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
    games: [{ id: "42", title: "Game", coverUrl: null }],
  })));
  const onSelect = vi.fn();
  render(<GameSelector selectedGame={null} onSelect={onSelect} />);
  fireEvent.change(screen.getByLabelText("Find a game"), { target: { value: "game" } });
  const radio = await screen.findByRole("radio", { name: "Game" });
  fireEvent.click(radio);
  expect(onSelect).toHaveBeenLastCalledWith({ id: "42", title: "Game", coverUrl: null });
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
