import { describe, expect, it } from "vitest";
import { dashboardPathFor, safeRedirect } from "@/lib/labels";

describe("post-login destination", () => {
  it("sends company accounts to the company dashboard", () => {
    expect(dashboardPathFor("empresa")).toBe("/empresa");
  });

  it("sends candidate accounts to the candidate dashboard", () => {
    expect(dashboardPathFor("candidato")).toBe("/candidato");
  });

  it("only accepts same-site redirect paths", () => {
    expect(safeRedirect("/vagas/123")).toBe("/vagas/123");
    expect(safeRedirect("https://evil.com")).toBeNull();
    expect(safeRedirect("//evil.com")).toBeNull();
  });
});
