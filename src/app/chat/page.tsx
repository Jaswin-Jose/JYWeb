import { redirect } from "next/navigation";
import { ChatRoom } from "@/components/chat/chat-room";
import { getProfile } from "@/lib/supabase/server";

export const metadata = { title: "Community Chat" };

export default async function ChatPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?next=/chat");

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-5">
        <p className="eyebrow">Members only</p>
        <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight">
          Community Chat
        </h1>
        <p className="mt-2 text-sm text-muted">
          One room, everyone in it. Be kind — this is a shared space.
        </p>
      </div>

      <div className="card flex h-[calc(100vh-19rem)] min-h-96 flex-col overflow-hidden">
        <ChatRoom profile={profile} className="flex-1" />
      </div>
    </div>
  );
}
