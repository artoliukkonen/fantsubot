import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  escapeName,
  getWeek,
  isSameWeek,
  parseDate,
  dateToApiDate,
  finnishToEnglish,
  abbreviationToDay,
  dateToShort,
} from "./utils.ts";

describe("escapeName", () => {
  it("escapes markdown characters in nicknames", () => {
    expect(escapeName("*bold*")).toBe("\\*bold\\*");
    expect(escapeName("__under__")).toBe("\\_\\_under\\_\\_");
    expect(escapeName("~~strike~~")).toBe("\\~\\~strike\\~\\~");
  });

  it("leaves plain nicknames untouched", () => {
    expect(escapeName("artoliukkonen")).toBe("artoliukkonen");
  });
});

describe("isSameWeek", () => {
  it("considers dates in the same week across a year boundary as the same week", () => {
    const dec28 = new Date(2026, 11, 28); // Mon Dec 28 2026
    const jan1 = new Date(2027, 0, 1); // Fri Jan 1 2027
    expect(isSameWeek(dec28, jan1)).toBe(true);
  });

  it("rejects dates in different weeks", () => {
    const dec28 = new Date(2026, 11, 28); // Mon Dec 28 2026
    const jan4 = new Date(2027, 0, 4); // Mon Jan 4 2027 (next week)
    expect(isSameWeek(dec28, jan4)).toBe(false);
  });

  it("treats identical dates as the same week", () => {
    const d = new Date(2026, 11, 28);
    expect(isSameWeek(d, d)).toBe(true);
  });
});

describe("signup week gate (regression)", () => {
  // getWeek reports week 53 vs week 0 for Dec 28 / Jan 1 and wrongly blocks signup.
  // isSameWeek anchors on Monday and handles year rollover correctly.
  it("does not rely on getWeek for same-week cross-year dates", () => {
    const dec28 = new Date(2026, 11, 28); // getWeek -> 53
    const jan1 = new Date(2027, 0, 1); // getWeek -> 0
    expect(getWeek(dec28, 1) !== getWeek(jan1, 1)).toBe(true); // old gate wrongly blocks
    expect(isSameWeek(dec28, jan1)).toBe(true); // new gate allows signup
  });
});

describe("parseDate", () => {
  it("converts DD.MM.YYYY to YYYY-M-D", () => {
    expect(parseDate("28.12.2026")).toBe("2026-12-28");
  });

  it("defaults to current year when year omitted", () => {
    const result = parseDate("28.12.");
    expect(result).toMatch(/^\d{4}-12-28$/);
  });
});

describe("dateToApiDate", () => {
  it("converts DD.MM.YYYY to zero-padded DD.MM.YYYY", () => {
    expect(dateToApiDate("3.1.2027")).toBe("03.01.2027");
  });

  it("defaults to current year when year omitted", () => {
    const result = dateToApiDate("3.1.");
    expect(result).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
  });
});

describe("finnishToEnglish", () => {
  it("maps Finnish weekday abbreviations to English", () => {
    expect(finnishToEnglish("ma")).toBe("monday");
    expect(finnishToEnglish("ti")).toBe("tuesday");
    expect(finnishToEnglish("ke")).toBe("wednesday");
    expect(finnishToEnglish("to")).toBe("thursday");
    expect(finnishToEnglish("pe")).toBe("friday");
    expect(finnishToEnglish("la")).toBe("saturday");
    expect(finnishToEnglish("su")).toBe("sunday");
  });

  it("returns empty string for unknown input", () => {
    expect(finnishToEnglish("xx")).toBe("");
  });
});

describe("dateToShort", () => {
  it("returns D.M. from a Date", () => {
    expect(dateToShort(new Date(2026, 11, 28))).toBe("28.12.");
  });
});

describe("abbreviationToDay", () => {
  beforeEach(() => {
    vi.setSystemTime(new Date(2026, 11, 28)); // Mon Dec 28 2026
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("converts a Finnish abbreviation to an ISO date string for the next occurrence", () => {
    // Monday Dec 28 2026; next Monday is Jan 4 2027
    const result = abbreviationToDay("ma");
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("returns correct year when crossing year boundary (Dec 28 -> Jan 3)", () => {
    // Dec 28 2026 is Monday; next Sunday is Jan 3 2027 (not 2026)
    expect(abbreviationToDay("su")).toBe("2027-1-3");
  });
});
