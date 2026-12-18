import { expect, test } from "@playwright/test";
import { Pool } from "pg";

test("contribute a catalog game and remove it with the private link", async ({ page, browser }) => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL must point to a dedicated migrated test database.");
  const pool = new Pool({ connectionString });
  let publicId: string | undefined;
  try {
    await page.route("https://images.igdb.com/**", (route) => route.fulfill({
      status: 200, contentType: "image/png",
      body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a2QAAAAASUVORK5CYII=", "base64"),
    }));
    await page.goto("/boards/new");
    await page.getByLabel("Board title").fill("A shared board");
    await page.getByRole("button", { name: /create my board/i }).click();
    const privateUrl = await page.getByLabel("Your private management link").inputValue();
    publicId = new URL(privateUrl).pathname.split("/")[2];
    await page.getByRole("link", { name: /continue to your board/i }).click();
    const boardUrl = page.url();
    await page.getByRole("link", { name: /fill a slot/i }).click();
    await page.getByLabel("Your nickname").fill("Sam");
    await page.getByLabel("Find a game").fill("fixture");
    await page.getByRole("radio", { name: "Fixture Quest" }).focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Selected game" })).toContainText("Fixture Quest");
    await page.getByRole("button", { name: "Change game" }).click();
    await page.getByRole("radio", { name: "Fixture Quest" }).click();
    await expect(page.getByRole("group", { name: "Selected game" })).toContainText("Fixture Quest");
    await page.getByLabel("A note").fill("A favorite!");
    // The shared provider gate requires 400ms between search and lookup.
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "Submit your pick" }).click();
    await expect(page.getByRole("heading", { name: "Slot filled. Nice pick!" })).toBeVisible();
    await page.getByRole("link", { name: "View board" }).click();
    await expect(page.getByRole("heading", { name: "Fixture Quest" })).toBeVisible();
    await expect(page.getByText("Picked by Sam")).toBeVisible();
    const filledCard = page.locator(".pick-card").filter({ hasText: "Fixture Quest" });
    const emptyCard = page.locator(".empty-slot").first();
    await expect(filledCard.locator("img")).toHaveAttribute("src", "https://images.igdb.com/igdb/image/upload/t_cover_big/co_fixture.jpg");
    await expect.poll(() => filledCard.locator("img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    await expect(filledCard.getByText("A favorite!")).toBeHidden();
    const filledBox = await filledCard.boundingBox();
    const emptyBox = await emptyCard.boundingBox();
    expect(Math.abs(filledBox!.height - emptyBox!.height)).toBeLessThan(1);
    await filledCard.hover();
    await expect(filledCard.getByText("A favorite!")).toBeVisible();
    await expect(filledCard.locator(".pick-note-overlay")).toHaveCSS("background-color", "rgba(238, 232, 220, 0.88)");

    await page.getByRole("link", { name: /fill a slot/i }).click();
    await page.getByLabel("Your nickname").fill("Another friend");
    await page.getByLabel("Find a game").fill("fixture");
    await page.getByRole("radio", { name: "Fixture Quest" }).click();
    await expect(page.getByRole("group", { name: "Selected game" })).toContainText("Fixture Quest");
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "Submit your pick" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "already on the board" })).toBeVisible();
    await page.getByRole("link", { name: /back to board/i }).click();

    const visitorContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    try {
      const visitor = await visitorContext.newPage();
      await visitor.goto(boardUrl);
      await expect(visitor.getByText("A favorite!")).toBeHidden();
      await visitor.getByRole("button", { name: "View note" }).click();
      await expect(visitor.getByText("A favorite!")).toBeVisible();
      await visitor.getByRole("button", { name: "Hide note" }).click();
      await expect(visitor.getByText("A favorite!")).toBeHidden();
      await expect(visitor.getByRole("button", { name: /remove/i })).toHaveCount(0);
    } finally { await visitorContext.close(); }

    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    await page.goto(privateUrl.replace(/#[^#]+$/, "#invalid"));
    await expect(page.getByRole("heading", { name: "Management link unavailable." })).toBeVisible();
    await page.goto(privateUrl);
    expect((await page.request.get(privateUrl)).headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { name: "Manage your board." })).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Remove Fixture Quest" }).click();
    await expect(page.getByText("No picks yet. Share your board to get started.")).toBeVisible();
    await page.getByRole("link", { name: /back to public board/i }).click();
    await expect(page.getByText("Empty Slot", { exact: true })).toHaveCount(12);
    const token = new URL(privateUrl).hash.slice(1);
    expect(await page.content()).not.toContain(token);
    expect(requests.every((url) => !url.includes(token))).toBe(true);
  } finally {
    if (publicId) await pool.query("DELETE FROM boards WHERE public_id = $1", [publicId]);
    await pool.end();
  }
});
