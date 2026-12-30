import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Opens the seat page of an event's last date, the emptiest one. */
async function openSeats(page: Page, slug = "seventeen-pianos") {
  await page.goto(`/en/events/${slug}`);
  await page.getByRole("link", { name: "Choose seats" }).last().click();
  await expect(page.getByRole("button", { name: "Find seats" })).toBeEnabled();
}
const yours = (page: Page) => page.getByRole("complementary", { name: "Your seats" });

test("search, filter and share the result", async ({ page, isMobile }) => {
  await page.goto("/en");
  await page.getByRole("searchbox").fill("lighthouse");
  await page.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/q=lighthouse/);
  await expect(page.getByRole("heading", { name: "Letters to a Lighthouse" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("1 event");
  if (isMobile) return;
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Category").selectOption("theatre");
  await expect(page).toHaveURL(/category=theatre/);
  await page.goBack();
  await expect(page).not.toHaveURL(/category/);
});

test("the language switch keeps the page", async ({ page, isMobile }) => {
  await page.goto("/en/events/the-cloud-tailor");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  await page.getByLabel("Language").locator("visible=true").selectOption("hy");
  await expect(page).toHaveURL(/\/hy\/events\/the-cloud-tailor/);
  await expect(page.locator("html")).toHaveAttribute("lang", "hy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ամպերի դերձակը");
});

test("hold, survive a reload, release", async ({ page }) => {
  await openSeats(page);
  await page.getByRole("button", { name: "Find seats" }).click();
  await expect(yours(page).getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Hold for 10 minutes" }).click();
  await expect(page.getByRole("timer")).toHaveText(/^(10:00|9:5\d)$/);
  await page.reload();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(yours(page).getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Let them go" }).click();
  await expect(page.getByRole("timer")).toBeHidden();
  await expect(page.getByText("Your seats are free again.")).toBeVisible();
});

test("two buyers want the same seats", async ({ page, browser }) => {
  const context = await browser.newContext();
  const other = await context.newPage();
  await openSeats(page);
  await openSeats(other);
  // Both are offered the same best seats before either one holds them.
  await other.route("**/taken", (route) => route.abort());
  await page.getByRole("button", { name: "Find seats" }).click();
  await other.getByRole("button", { name: "Find seats" }).click();
  await page.getByRole("button", { name: /^Hold for/ }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await other.getByRole("button", { name: /^Hold for/ }).click();
  await expect(other.getByText(/^Someone just took Row/)).toBeVisible();
  await other.unroute("**/taken");
  await other.getByRole("button", { name: "Show seats nearby" }).click();
  await other.getByRole("button", { name: /^Hold for/ }).click();
  await expect(other.getByRole("timer")).toBeVisible();
  for (const p of [page, other]) {
    await p.getByRole("button", { name: "Let them go" }).click();
    await expect(p.getByRole("timer")).toBeHidden();
  }
  await context.close();
});

test("a seat taken elsewhere disappears without reloading", async ({ page, browser }) => {
  const context = await browser.newContext();
  const other = await context.newPage();
  await openSeats(page);
  await openSeats(other);
  await page.getByRole("button", { name: "Find seats" }).click();
  await other.getByRole("button", { name: "Find seats" }).click();
  await other.getByRole("button", { name: /^Hold for/ }).click();
  await expect(page.getByText(/^Someone just took/)).toBeVisible({ timeout: 8000 });
  await other.getByRole("button", { name: "Let them go" }).click();
  await expect(other.getByRole("timer")).toBeHidden();
  await context.close();
});

test("time runs out", async ({ page }) => {
  await openSeats(page);
  await page.getByRole("button", { name: "Find seats" }).click();
  await page.route("**/hold", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const response = await route.fetch();
    const body = (await response.json()) as { now: number };
    await route.fulfill({ response, json: { ...body, expiresAt: body.now + 2000 } });
  });
  // The real hold lasts ten minutes, so the server still counts those seats as taken.
  await page.route("**/taken", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...((await response.json()) as object), held: [] } });
  });
  await page.getByRole("button", { name: /^Hold for/ }).click();
  await expect(page.getByText("Less than two minutes left")).toBeVisible();
  await expect(page.getByText(/^Your time ran out/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Hold for/ })).toBeVisible();
});

test("choose seats with the keyboard only", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await openSeats(page, "duduk-and-strings");
  await page.getByRole("radio", { name: "Map" }).focus();
  await page.keyboard.press("ArrowRight");
  const list = page.getByRole("region", { name: "List" });
  const first = list.getByRole("button").first();
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(yours(page).getByRole("listitem")).toHaveCount(1);
});

test("tap a seat on the map", async ({ page, isMobile }) => {
  await openSeats(page, "duduk-and-strings");
  const canvas = page.locator("canvas");
  await page.getByRole("button", { name: "Find seats" }).click(); // zooms in on free seats
  await page.waitForTimeout(500);
  await expect(yours(page).getByRole("listitem")).toHaveCount(2);
  const box = (await canvas.boundingBox())!;
  // The suggested pair is centred: its right-hand seat is just right of the middle.
  const spot = { x: box.width / 2 + 13, y: box.height / 2 };
  if (isMobile) await canvas.tap({ position: spot });
  else await canvas.click({ position: spot });
  await expect(yours(page).getByRole("listitem")).toHaveCount(1);
});

test("other websites cannot hold seats for a visitor", async ({ request }) => {
  const data = { seats: [1] };
  expect((await request.post("/api/dates/3/hold", { data, headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await request.post("/api/dates/3/hold", { data })).status()).toBe(403);
});

test("unknown addresses, sold-out and cancelled events", async ({ page }) => {
  expect((await page.goto("/ru/events/nothing-here"))?.status()).toBe(404);
  expect((await page.goto("/en/nope"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This seat is empty");
  await page.goto("/en/events/paper-crown-cabaret");
  await expect(page.getByText(/has cancelled this event/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Choose seats" })).toHaveCount(0);
  await page.goto("/en/events/three-sisters-one-oven");
  await expect(page.locator("#dates").getByText("Sold out")).toBeVisible();
});

test("the street map fills its box and shows every venue", async ({ page }) => {
  await page.route("https://tiles.openfreemap.org/**", (r) => r.fulfill({ json: { version: 8, sources: {}, layers: [] } }));
  await page.goto("/en/venues");
  const map = page.getByRole("region", { name: "Venues" });
  await expect(map.locator(".hraver-pin")).toHaveCount(4);
  expect((await map.boundingBox())?.height).toBeGreaterThan(300);
});

for (const path of ["/en", "/hy/events", "/ru/events?view=calendar", "/en/events/the-cloud-tailor", "/hy/venues/karas-theatre", "/ru/artists/tsiran-radio", "seats"]) {
  test(`no accessibility errors, overflow or console errors: ${path}`, async ({ page }) => {
    const problems: string[] = [];
    // Street tiles come from outside and may be blocked where the tests run.
    await page.route("https://tiles.openfreemap.org/**", (r) => r.fulfill({ json: { version: 8, sources: {}, layers: [] } }));
    page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    page.on("pageerror", (e) => problems.push(e.message));
    if (path === "seats") await openSeats(page);
    else await page.goto(path);
    await page.waitForTimeout(800);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(
      violations.map(
        (v) =>
          `${v.id}: ${v.nodes
            .map((n) => n.target.join(" "))
            .slice(0, 3)
            .join(" | ")}`,
      ),
    ).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}
