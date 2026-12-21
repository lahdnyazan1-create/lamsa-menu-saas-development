import chrome from "@sparticuz/chromium";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: await chrome.executablePath(),
  args: chrome.args,
  headless: true,
});
try {
  const p = await b.newPage({ viewport: { width: 1380, height: 960 } });
  p.on("pageerror", (e) => console.log(e.message));
  p.on("response", (r) => {
    if (!r.ok()) console.log("error", r.url(), r.status());
  });
  p.setDefaultTimeout(5000);
  await p.goto(process.env.BASE_URL || "http://localhost:3000", {
    waitUntil: "networkidle",
  });
  for (const width of [360, 820, 1280]) {
    await p.setViewportSize({ width, height: 880 });
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
  }
  const click = async (n) =>
    p.getByRole("button", { name: n, exact: true }).first().click();
  await click("المطاعم");
  await click("رابط المنيو");
  const url = await p.locator("dialog a").getAttribute("href");
  await click("إغلاق");
  await click("تصميم المنيو");
  await p
    .locator("dialog input[type=text],dialog input:not([type])")
    .first()
    .fill("علامة التجربة");
  await click("حفظ المسودة");
  await p.waitForSelector("dialog", { state: "hidden" });
  const q = await b.newPage();
  const check = async (y) => {
    await q.goto(url);
    assert.equal((await q.innerText("body")).includes("علامة التجربة"), y);
  };
  await check(false);
  await click("تصميم المنيو");
  await click("نشر التصميم");
  await p.waitForSelector("dialog", { state: "hidden" });
  await check(true);
  await click("تصميم المنيو");
  await click("التراجع عن النشر");
  await p.waitForSelector("dialog", { state: "hidden" });
  await check(false);
  await click("تصميم المنيو");
  await p.locator("dialog select").first().selectOption("t2");
  await click("نشر التصميم");
  await p.waitForSelector("dialog", { state: "hidden" });
  await check(false);
  assert.equal(await q.locator(".f2").count(), 1);
  assert.ok((await q.innerText("body")).includes("لاتيه"));
  await q.goto(url.replace("menu-1", "menu-2"));
  assert.equal(await q.locator(".f1").count(), 1);
  assert.ok((await q.innerText("body")).includes("ستيك"));
  console.log(
    "PASS widths, draft privacy, publish, rollback, template switch, product retention, second restaurant",
  );
} finally {
  await b.close();
}
