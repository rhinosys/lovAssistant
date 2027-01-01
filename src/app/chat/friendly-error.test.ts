import { describe, expect, it } from "vitest";
import { friendlyError } from "./friendly-error";

describe("friendlyError", () => {
  it.each([[401, "MISTRAL_AUTH_ERROR"], [429, "MISTRAL_RATE_LIMIT"], [503, "OLLAMA_UNAVAILABLE"], [504, "TIMEOUT"], [400, "VALIDATION_ERROR"], [undefined, undefined]])(
    "never shows technical terms to members (%s %s)", (status, code) => {
      const text = friendlyError(status, code);
      expect(text.length).toBeGreaterThan(20);
      expect(text).not.toMatch(/API|\.env|Mistral|Ollama|_/i);
    });
});
