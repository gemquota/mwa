import { describe, expect, test } from "bun:test";
import { parseSseFrame } from "./protocol";

describe("parseSseFrame", () => {
  test("parses JSON data events", () => {
    expect(parseSseFrame('event: message\ndata: {"type":"status","status":"running"}')).toEqual({ type: "status", status: "running" });
  });
  test("joins multiline data fields before JSON parsing", () => {
    expect(parseSseFrame('data: {"type":"output",\ndata: "text":"hello"}')).toEqual({ type: "output", text: "hello" });
  });
  test("ignores frames without data", () => {
    expect(parseSseFrame(": keepalive")).toBeNull();
  });
  test("rejects unknown event types", () => {
    expect(parseSseFrame('data: {"type":"arbitrary"}')).toBeNull();
  });
  test("rejects malformed JSON", () => {
    expect(() => parseSseFrame("data: {")).toThrow();
  });
});
