/** What the sign-in and sign-up pages say after a trip to Google. */
export const googleNotices = {
  failed: {
    title: "Google sign in failed",
    text: "Please try Google again, or use your email address and a password.",
  },
  cancelled: {
    title: "Google sign in was cancelled",
    text: "Please try Google again, or use your email address and a password.",
  },
  expired: {
    title: "Google verification expired",
    text: "Your Google verification has expired. Complete the form, then continue with Google again on the final step.",
  },
  "not-linked": {
    title: "Google sign in could not be completed",
    text: "We could not link this Google account to a TutorSeekers account. If you signed up with this email address, please verify it using the link we emailed you, then try again.",
  },
  suspended: {
    title: "Google sign in could not be completed",
    text: "This account has been suspended. Please contact us.",
  },
  town: {
    title: "Signup error",
    text: "Please choose your town again.",
  },
};

export type GoogleNotice = keyof typeof googleNotices;

export const isGoogleNotice = (value: unknown): value is GoogleNotice =>
  typeof value === "string" && Object.hasOwn(googleNotices, value);
