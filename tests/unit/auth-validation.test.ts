import { describe, expect, it } from "vitest";
import { formatAuthError } from "@/features/auth/auth-errors";
import { resetPasswordSchema, signInSchema, signUpSchema } from "@/lib/validation/auth";

describe("auth validation schemas", () => {
  it("accepts valid sign-in credentials and rejects short passwords", () => {
    expect(
      signInSchema.safeParse({ email: "student@example.com", password: "password123" }).success,
    ).toBe(true);

    const invalid = signInSchema.safeParse({ email: "bad-email", password: "short" });
    expect(invalid.success).toBe(false);
  });

  it("enforces matching passwords during sign-up", () => {
    const mismatch = signUpSchema.safeParse({
      fullName: "Ravi Kumawat",
      email: "ravi@example.com",
      password: "password123",
      confirmPassword: "password456",
    });

    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.path).toContain("confirmPassword");
    }

    expect(
      signUpSchema.safeParse({
        fullName: "Ravi Kumawat",
        email: "ravi@example.com",
        password: "password123",
        confirmPassword: "password123",
      }).success,
    ).toBe(true);
  });

  it("validates email for password reset", () => {
    expect(resetPasswordSchema.safeParse({ email: "ravi@example.com" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("formats Supabase email rate limit errors with actionable guidance", () => {
    const formatted = formatAuthError({
      message: "email rate limit exceeded",
      code: "over_email_send_rate_limit",
      status: 429,
    });
    expect(formatted).toContain("Confirm email");

    expect(formatAuthError({ message: "Invalid login credentials", status: 400 })).toBe(
      "Invalid login credentials",
    );
  });
});
