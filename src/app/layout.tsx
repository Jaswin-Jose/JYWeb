import type { Metadata } from "next";
import { Inter, Fraunces, Noto_Sans_Malayalam } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ChatDock } from "@/components/chat/chat-dock";
import { getProfile } from "@/lib/supabase/server";
import { robotsPolicy, siteUrl } from "@/lib/visibility";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
});

const malayalam = Noto_Sans_Malayalam({
  variable: "--font-malayalam",
  subsets: ["malayalam"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Link-only until NEXT_PUBLIC_SITE_VISIBILITY is set to "public".
  robots: robotsPolicy,
  title: {
    default: "Jesus Youth · CET Campus",
    template: "%s · Jesus Youth CET",
  },
  description:
    "The campus unit of Jesus Youth at College of Engineering Trivandrum — gatherings, reflections, prayer requests, notices and the people who make it.",
  openGraph: {
    title: "Jesus Youth · CET Campus",
    description:
      "Gatherings, reflections, prayer requests and the people who make it.",
    type: "website",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const profile = await getProfile();

  return (
    <html
      lang="en"
      className={`${inter.variable} ${fraunces.variable} ${malayalam.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        {/* Applied before paint so the chosen theme never flashes the wrong one. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('jy-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <SiteHeader profile={profile} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <ChatDock profile={profile} />
      </body>
    </html>
  );
}
