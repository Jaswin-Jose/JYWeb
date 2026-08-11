"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ErrorNote } from "@/components/ui";

/**
 * Google is the only sign-in method.
 *
 * Every student already has a Google account, so this removes passwords,
 * confirmation emails and reset links entirely — along with the email
 * deliverability problems that come with them. Profiles are created by the
 * handle_new_user trigger, which reads the name and avatar Google supplies.
 */
export function LoginForm({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    // On success the browser navigates to Google, so this only runs on failure.
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  return (
    <div className="card p-6">
      <button
        onClick={signIn}
        disabled={busy}
        className="btn btn-ghost w-full !py-3 !text-[0.95rem]"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0012 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.11a6.6 6.6 0 010-4.22V7.05H2.18a11 11 0 000 9.9l3.66-2.84z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.46 14.97.5 12 .5A11 11 0 002.18 7.05l3.66 2.84c.87-2.6 3.3-4.14 6.16-4.14z"
          />
        </svg>
        {busy ? "Taking you to Google…" : "Continue with Google"}
      </button>

      {error && (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <p className="mt-5 text-center text-xs leading-relaxed text-subtle">
        We only ever see your name, email and profile picture. Nothing is posted
        anywhere on your behalf.
      </p>
    </div>
  );
}
