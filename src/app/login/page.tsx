import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { LogoLockup } from "@/components/logo";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const params = await searchParams;
  const next = safeNext(params.next);
  const error = typeof params.error === "string" ? params.error : null;

  if (user) redirect(next);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
      <div className="mb-8 text-center">
        <LogoLockup size={64} className="mx-auto" />
        <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight">
          Welcome
        </h1>
        <p className="mt-2 text-sm text-muted">
          Sign in with Google to write, comment, upvote and join the chat.
          Reading the site and posting a prayer request never needs an account.
        </p>
      </div>
      {error && (
        <div className="mb-5 rounded-xl border border-maroon/30 bg-maroon-wash p-4">
          <p className="text-sm font-semibold text-maroon">
            That sign-in didn&apos;t complete
          </p>
          <p className="mt-2 text-xs text-muted">
            Try again below. If it keeps failing, the sign-in was probably
            started in one browser and finished in another — begin and end it in
            the same one.
          </p>
          <details className="mt-2">
            <summary className="cursor-pointer text-xs text-subtle">
              Technical detail
            </summary>
            <p className="mt-1 text-xs text-subtle">{error}</p>
          </details>
        </div>
      )}

      <LoginForm next={next} />
    </div>
  );
}
