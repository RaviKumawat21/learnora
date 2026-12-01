import type { AuthError } from "@supabase/supabase-js";

/**
 * Translates raw Supabase Auth errors into clear, actionable user-facing messages.
 */
export function formatAuthError(error: {
  message: string;
  code?: AuthError["code"];
  status?: number;
}): string {
  const normalized = error.message.toLowerCase();

  if (
    error.status === 429 ||
    error.code === "over_email_send_rate_limit" ||
    normalized.includes("email rate limit exceeded")
  ) {
    return "Email sending rate limit reached on Supabase's default mailer (2 emails/hour). Wait before retrying, or disable 'Confirm email' in Supabase Authentication settings for instant sign-up.";
  }

  return error.message;
}
