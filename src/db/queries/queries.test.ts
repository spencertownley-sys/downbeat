import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb, insertBand, insertMember, insertPreClerkLeader, resetTestDb, type TestDb } from "@/test/db";

const holder = vi.hoisted(() => ({ db: null as unknown as TestDb }));
vi.mock("@/db", () => ({
  get db() {
    return holder.db;
  },
}));

const { getBandForLeader, getBandSettingsForLeader } = await import("./bands");
const { getMemberByToken } = await import("./members");

let leader: Awaited<ReturnType<typeof insertPreClerkLeader>>;
let band: Awaited<ReturnType<typeof insertBand>>;

beforeAll(async () => {
  holder.db = await createTestDb();
});

beforeEach(async () => {
  await resetTestDb(holder.db);
  leader = await insertPreClerkLeader(holder.db, []);
  band = await insertBand(holder.db, leader.id, "Basement Tapes");
});

describe("malformed ids", () => {
  it("are not found instead of a Postgres error", async () => {
    await expect(getBandForLeader("new", leader.id)).resolves.toBeNull();
    await expect(getBandSettingsForLeader("new", leader.id)).resolves.toBeNull();
    await expect(getMemberByToken(band.slug, "not-a-token")).resolves.toBeNull();
  });

  it("don't get in the way of real ids", async () => {
    const alex = await insertMember(holder.db, band.id, "Alex");
    expect((await getBandForLeader(band.id, leader.id))?.id).toBe(band.id);
    expect((await getBandSettingsForLeader(band.id, leader.id))?.id).toBe(band.id);
    expect((await getMemberByToken(band.slug, alex.memberToken))?.member.id).toBe(alex.id);
  });
});
