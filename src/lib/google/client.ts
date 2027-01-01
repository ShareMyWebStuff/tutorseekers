/**
 * Asks our server to start or finish with Google, then goes where it says.
 * Returns the problem if it could not.
 */
export async function continueWithGoogle(
  step: "start" | "finish",
  body: { next?: string; details?: unknown },
): Promise<{ status: number; message: string } | null> {
  try {
    const response = await fetch(`/api/auth/google/${step}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const answer = await response.json();
    if (!response.ok) {
      return { status: response.status, message: answer.message };
    }
    window.location.assign(answer.url);
    return null;
  } catch {
    return {
      status: 0,
      message: "We could not reach the server. Please try again.",
    };
  }
}
