import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// A failed db write used to be an unhandled rejection that killed the whole
// process (EBUSY renaming .db.json.tmp on a docker bind mount).
describe("db write failures", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock("lowdb/node");
  });

  it("logs instead of crashing when the write cannot be committed", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const write = vi.fn().mockRejectedValue(
      Object.assign(new Error("EBUSY: resource busy or locked"), { code: "EBUSY" })
    );

    vi.doMock("lowdb/node", () => ({
      JSONFilePreset: async (_file: string, defaultData: unknown) => ({
        data: defaultData,
        write,
      }),
    }));

    const { addReg } = await import("./db.ts");

    // Would throw an unhandled rejection before the fix and abort the process.
    expect(() => addReg("tester", "2027-1-2")).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(write).toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to write db.json",
      expect.anything()
    );
  });

  it("still stores the registration in memory when the write fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    vi.doMock("lowdb/node", () => ({
      JSONFilePreset: async (_file: string, defaultData: unknown) => ({
        data: defaultData,
        write: vi.fn().mockRejectedValue(new Error("EBUSY")),
      }),
    }));

    const { addReg, getReg } = await import("./db.ts");

    addReg("tester", "2027-1-2");
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getReg("tester", "2027-1-2")).toEqual({
      userId: "tester",
      date: "2027-1-2",
    });
  });
});