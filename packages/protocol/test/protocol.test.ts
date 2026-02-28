import { describe, expect, it } from "vitest";
import { parseInboundFrame } from "../src/schema.js";

describe("protocol parser", () => {
  it("parses connect frame", () => {
    const frame = parseInboundFrame({
      type: "connect",
      params: { role: "client", auth: { token: "abc" } }
    });

    expect(frame.type).toBe("connect");
  });

  it("throws on invalid request frame", () => {
    expect(() =>
      parseInboundFrame({
        type: "req",
        id: "",
        method: "health"
      })
    ).toThrow();
  });
});
