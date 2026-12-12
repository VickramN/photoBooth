import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("joins class names and skips falsy values", () => {
    const isHidden = false;
    expect(cn("rounded", isHidden && "hidden", undefined, "shadow")).toBe(
      "rounded shadow",
    );
  });

  it("lets a later Tailwind class override a conflicting earlier one", () => {
    expect(cn("px-2 bg-sand", "px-4")).toBe("bg-sand px-4");
  });
});
