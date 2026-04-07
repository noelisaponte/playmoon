import { describe, it, expect, vi, beforeEach } from "vitest";
import { logSocketError } from "../src/controllers/socket.controller.ts";
import type { GameServerSocket } from "../src/types.ts";

const mockSocket = { id: "test-socket-123" } as GameServerSocket;

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("logSocketError", () => {
  it("should log the error message when given an Error instance", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const error = new Error("something went wrong");

    logSocketError(mockSocket, error);

    expect(consoleSpy).toHaveBeenCalledOnce();
    expect(consoleSpy).toHaveBeenCalledWith(
      'ERR! [test-socket-123] error message: "something went wrong"',
    );
  });

  it("should log JSON-stringified error when given a non-Error value", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    logSocketError(mockSocket, { code: 404, reason: "not found" });

    expect(consoleSpy).toHaveBeenCalledOnce();
    expect(consoleSpy).toHaveBeenCalledWith(
      'ERR! [test-socket-123] unexpected error {"code":404,"reason":"not found"}',
    );
  });

  it("should handle a string error", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    logSocketError(mockSocket, "raw string error");

    expect(consoleSpy).toHaveBeenCalledOnce();
    expect(consoleSpy).toHaveBeenCalledWith(
      'ERR! [test-socket-123] unexpected error "raw string error"',
    );
  });

  it("should handle null error", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    logSocketError(mockSocket, null);

    expect(consoleSpy).toHaveBeenCalledOnce();
    expect(consoleSpy).toHaveBeenCalledWith("ERR! [test-socket-123] unexpected error null");
  });

  it("should handle undefined error", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    logSocketError(mockSocket, undefined);

    expect(consoleSpy).toHaveBeenCalledOnce();
    expect(consoleSpy).toHaveBeenCalledWith("ERR! [test-socket-123] unexpected error undefined");
  });

  it("should use the socket id in the log message", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const otherSocket = { id: "other-socket-456" } as GameServerSocket;

    logSocketError(otherSocket, new Error("test"));

    expect(consoleSpy).toHaveBeenCalledWith('ERR! [other-socket-456] error message: "test"');
  });
});
