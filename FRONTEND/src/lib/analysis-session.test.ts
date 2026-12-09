import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAnalysisSessionHeaders } from "@/lib/analysis-session";

describe("analysis sessions", () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
      crypto: {
        getRandomValues: (bytes: Uint8Array) => {
          bytes.fill(42);
          return bytes;
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates and reuses an unguessable session token for history ownership", () => {
    const first = getAnalysisSessionHeaders()["X-Analysis-Session"];
    const second = getAnalysisSessionHeaders()["X-Analysis-Session"];

    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(second).toBe(first);
  });
});
