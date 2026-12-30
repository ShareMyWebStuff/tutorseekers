type ClientError = { status: number; code?: string } | null;

/** Turns a Better Auth error into words people can act on. */
export function authMessage(error: ClientError): string {
  if (error?.status === 429) {
    return "Too many tries. Please wait a minute and try again.";
  }
  switch (error?.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email address and password do not match an account.";
    case "INVALID_TOKEN":
      return "This link has expired or was already used. Please ask for a new one.";
    case "BANNED_USER":
      return "This account has been suspended. Please contact us.";
    default:
      return "Something went wrong. Please try again.";
  }
}
