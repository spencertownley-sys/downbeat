import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { bandDayLabels, bands } from "@/db/schema";
import { createTestDb, insertBand, insertPreClerkLeader, resetTestDb, type TestDb } from "@/test/db";

const holder = vi.hoisted(() => ({ db: null as unknown as TestDb, profile: null as unknown }));
vi.mock("@/db", () => ({
  get db() {
    return holder.db;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getCurrentProfile: async () => holder.profile }));

const { addDayLabel, deleteBand, removeDayLabel, updateBandSettings } = await import("./bands");

let band: Awaited<ReturnType<typeof insertBand>>;

beforeAll(async () => {
  holder.db = await createTestDb();
});

beforeEach(async () => {
  await resetTestDb(holder.db);
  const leader = await insertPreClerkLeader(holder.db, []);
  holder.profile = leader;
  // Nov 2026, weekends only.
  band = await insertBand(holder.db, leader.id, "Basement Tapes");
  await holder.db.update(bands).set({ activeDays: [0, 6] }).where(eq(bands.id, band.id));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const labels = () => holder.db.select().from(bandDayLabels);

describe("addDayLabel", () => {
  it("labels event days", async () => {
    expect(await addDayLabel(band.id, ["2026-11-01", "2026-11-07", "2026-11-07"], "Load-in")).toEqual({ ok: true });
    expect((await labels()).map((l) => l.date).sort()).toEqual(["2026-11-01", "2026-11-07"]);
  });

  it("refuses days the event skips or that fall outside it", async () => {
    for (const date of ["2026-11-02", "2026-10-31", "2026-12-05", "2026-11-31", "nope"]) {
      expect(await addDayLabel(band.id, ["2026-11-01", date], "Load-in")).toEqual({
        ok: false,
        error: "You can only label days that are part of this event.",
      });
    }
    expect(await labels()).toHaveLength(0);
  });

  it("caps the label length", async () => {
    expect((await addDayLabel(band.id, ["2026-11-01"], "x".repeat(41))).ok).toBe(false);
    expect((await addDayLabel(band.id, ["2026-11-01"], "x".repeat(40))).ok).toBe(true);
  });
});

describe("malformed ids", () => {
  it("are 'Event not found' instead of a database error", async () => {
    const notFound = { ok: false, error: "Event not found." };
    expect(await addDayLabel("new", ["2026-11-01"], "Load-in")).toEqual(notFound);
    expect(await removeDayLabel("new", "2026-11-01")).toEqual(notFound);
    expect(await deleteBand("new")).toEqual(notFound);
    expect(await updateBandSettings("new", {} as never)).toEqual(notFound);
  });
});
