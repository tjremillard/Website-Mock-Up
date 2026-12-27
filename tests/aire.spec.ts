import { test, expect } from "@playwright/test";
import {
  rent,
  scoped,
  expiration,
  day,
  cents,
  validate,
  open,
  timeline,
  instant,
  local,
  vendors,
} from "../src/aire/model";
import { seed } from "../src/aire/seed";
import { authorize } from "../src/aire/store";
test("lease and Eastern calendar boundaries", () => {
  const l = {
    ...scoped(),
    tenant: "t0",
    rent: cents("12000.00"),
    dollar: null,
    terms: { Status: "Active", Billing: "Annually" },
  };
  expect(rent([l]).total).toBe("$1,000");
  expect(rent([l, { ...l, rent: null }]).missing).toBe(1);
  expect(
    rent([l, { ...l, terms: { ...l.terms, Status: "Holdover" } }]).total,
  ).toBe("$1,000");
  expect(expiration("2024-02-29", "1", "1", "Automatic")).toBe("2025-02-28");
  expect(day("2026-01-01T04:59:00Z")).toBe("2025-12-31");
  expect(local(instant("2026-06-01T09:30"))).toBe("2026-06-01T09:30");
});
test("seed relationships, roles and isolation", async () => {
  const original = global.fetch;
  global.fetch = async () => new Response("sample");
  try {
    const { d } = await seed();
    validate(d);
    expect(open(d, "Ticket")).toHaveLength(3);
    expect(open(d, "Project")).toHaveLength(2);
    expect(timeline(d, "w3")).toHaveLength(5);
    expect(rent(d.leases).total).toBe("$9,500");
    expect(
      vendors(d, true).find((v) => v.contact === "c0")?.items,
    ).toHaveLength(1);
    expect(() => authorize(d, true)).toThrow();
    const foreign = structuredClone(d);
    foreign.people[0].org = "elsewhere";
    expect(() => validate(foreign)).toThrow();
    const other = structuredClone(d);
    other.entries[0].site = "other";
    expect(() => validate(other)).toThrow();
    d.entries[4].files[0].version = "bad";
    expect(() => validate(d)).toThrow();
  } finally {
    global.fetch = original;
  }
});
test("overview and site history survive refresh",async({page})=>{
 await page.goto("/sites/ma-1304")
 await expect(page.getByText("$9,500")).toBeVisible()
 await page.screenshot({path:"/workspace/overview.png"})
 for(const num of ["MA-1304A","MA-1304"]){
 await page.getByRole("button",{name:"Edit"}).first().click()
 await page.getByLabel("Site number").fill(num)
 await page.getByText("Save changes").click()
 await expect(page.getByRole("dialog")).toHaveCount(0)
 await page.reload()
 await expect(page.locator("h1")).toContainText(num)
 }
 await page.getByLabel("Site menu").click()
 await page.getByText("Change History").click()
 await expect(page.getByRole("dialog").getByText(/MA-1304A/)).toHaveCount(2)
})
