import { describe, expect, it } from "vitest";
import { auth } from "@/lib/auth";

describe("auth configuration", () => {
  it("initializes Better Auth", () => {
    expect(auth).toBeDefined();
  });
});
