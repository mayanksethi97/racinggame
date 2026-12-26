import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
test("customization persists, race starts, touch controls and pause work", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#route").tap();
  await page.getByText(/Connaught Place Run/).tap();
  await page.locator("#garage").tap();
  await page.getByText("Mahindra Thar").tap();
  await page.locator(".colors button").nth(2).tap();
  await page.getByText("Eco", { exact: true }).tap();
  await page.locator("#done").tap();
  await page.reload();
  await expect(page.locator("#carName")).toHaveText("Mahindra Thar");
  await expect(page.locator("#route")).toContainText("Connaught Place Run");
  await page.locator("#start").tap();
  const pedal = await page.getByText("GAS", { exact: true }).boundingBox();
  await page.mouse.move(pedal.x + 12, pedal.y + 12);
  await page.mouse.down();
  await expect(page.locator("#speed")).toHaveText(/[1-9]/, { timeout: 16000 });
  await page.mouse.up();
  await page.locator("#pause").tap();
  await page.locator("#resume").tap();
  await page.keyboard.press("Escape");
  await page.locator("#exit").tap();
  await expect(page.locator("#home")).toBeVisible();
  expect(errors).toEqual([]);
});
