import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";

test("create, save the private link, share and revisit a board", async ({ page, browser }) => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL must point to a dedicated migrated test database.");
  const pool = new Pool({ connectionString });
  let publicId: string | undefined;

  try {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    await page.getByRole("link", { name: /create a board/i }).first().click();
    await expect(page.getByLabel("Board title")).toHaveValue("12 for 12 challenge");
    await page.getByLabel("Board title").fill("Our game night");
    await page.getByRole("button", { name: /create my board/i }).click();
    await expect(page.getByRole("heading", { name: "Your board is ready!" })).toBeVisible();
    const privateUrl = await page.getByLabel("Your private management link").inputValue();
    const match = privateUrl.match(/\/manage\/([^/#]+)#([^/#]+)$/);
    expect(match).not.toBeNull();
    publicId = match![1];
    const token = match![2];
    await page.getByRole("button", { name: /copy private link/i }).click();
    await expect(page.getByRole("status")).toContainText("Link copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(privateUrl);

    await page.getByRole("link", { name: /continue to your board/i }).click();
    await expect(page.getByRole("heading", { name: "Our game night" })).toBeVisible();
    await expect(page.getByText("Empty Slot", { exact: true })).toHaveCount(12);
    await expect(page.getByText(/Expires/)).toBeVisible();
    await page.getByRole("button", { name: /copy invite link/i }).click();
    await expect(page.getByRole("status")).toContainText("Link copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
    expect(await page.content()).not.toContain(token);

    await pool.query(
      "INSERT INTO picks (board_id, slot_index, provider, provider_game_id, game_title, nickname, note) SELECT id, 0, 'igdb', '42', 'A great game', 'Sam', 'Play this' FROM boards WHERE public_id = $1",
      [publicId],
    );
    const second = await browser.newContext({ viewport: { width: 390, height: 844 } });
    try {
      const visitor = await second.newPage();
      await visitor.goto(page.url());
      await expect(visitor.getByRole("heading", { name: "A great game" })).toBeVisible();
      await expect(visitor.getByText("Picked by Sam")).toBeVisible();
      await expect(visitor.getByText("Play this")).toBeHidden();
      await visitor.getByRole("button", { name: "View note" }).click();
      await expect(visitor.getByText("Play this")).toBeVisible();
      await expect(visitor.getByText("Empty Slot", { exact: true })).toHaveCount(11);
      await expect(visitor.getByLabel("Cover unavailable")).toBeVisible();
      expect((await new AxeBuilder({ page: visitor }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations).toEqual([]);
      expect(await visitor.content()).not.toContain(token);
    } finally {
      await second.close();
    }

    await pool.query("UPDATE boards SET created_at = now() - interval '2 years', expires_at = now() - interval '1 second' WHERE public_id = $1", [publicId]);
    await page.reload();
    await expect(page.getByText(/board may have expired/i)).toBeVisible();
  } finally {
    if (publicId) await pool.query("DELETE FROM boards WHERE public_id = $1", [publicId]);
    await pool.end();
  }
});
