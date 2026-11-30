import { expect, test } from "@playwright/test";

const CALC2_PAGES = [
  { path: "/tools/calc/ob/pul", title: /PUL.*β-hCG/i },
  { path: "/tools/calc/ob/vte", title: /Риск ВТЭО/i },
  { path: "/tools/calc/ob/gdm", title: /ГСД: ОГТТ/i },
  { path: "/tools/calc/ob/pph", title: /ПРК: кровопотеря/i },
  { path: "/tools/calc/gyn/figo", title: /FIGO-стадирование/i },
  { path: "/tools/calc/gyn/roma", title: /ROMA \(HE4/i },
  { path: "/tools/calc/gyn/lab-indices", title: /Лабораторные индексы/i },
] as const;

test.describe("Calc 2.0 API", () => {
  test("GET /api/calcs2 returns tool catalog", async ({ request }) => {
    const res = await request.get("/api/calcs2");
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { tools?: Array<{ id: string }> };
    expect(body.tools?.map((t) => t.id).sort()).toEqual(
      ["figo", "gdm", "lab", "pph", "pul", "roma", "vte"].sort(),
    );
  });

  test("POST pul golden vector", async ({ request }) => {
    const res = await request.post("/api/calcs2", {
      headers: { "Content-Type": "application/json" },
      data: {
        tool: "pul",
        payload: { hcg0: 1200, hcg48: 1800, progesteroneNgMl: 12 },
      },
    });
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { headline?: string; disclaimer?: string };
    expect(body.headline).toBeTruthy();
    expect(body.disclaimer).toMatch(/не диагноз|специалист/i);
  });

  test("POST rejects invalid tool with 400", async ({ request }) => {
    const res = await request.post("/api/calcs2", {
      headers: { "Content-Type": "application/json" },
      data: { tool: "not_a_tool", payload: {} },
    });
    expect(res.status()).toBe(400);
  });
});

test.describe("Calc 2.0 pages", () => {
  for (const route of CALC2_PAGES) {
    test(`GET ${route.path} loads`, async ({ request, page }) => {
      const res = await request.get(route.path);
      expect(res.status()).toBe(200);

      await page.goto(route.path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(route.title);
    });
  }
});