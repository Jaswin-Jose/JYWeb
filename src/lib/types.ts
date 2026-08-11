/**
 * Hand-written mirror of supabase/schema.sql.
 * If you change the schema, change this too — or regenerate with:
 *   npx supabase gen types typescript --project-id <id> > src/lib/types.ts
 */

export type Role = "member" | "admin";
export type MediaType = "text" | "image" | "video" | "audio";
export type PrayerCategory =
  | "general"
  | "healing"
  | "family"
  | "studies"
  | "vocation"
  | "thanksgiving";
export type PrayerStatus = "approved" | "hidden" | "answered";
export type BlogStatus = "published" | "draft" | "hidden";
export type PrayerKind =
  | "daily"
  | "morning"
  | "night"
  | "marian"
  | "eucharistic"
  | "seasonal";

export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  batch: string | null;
  role: Role;
  created_at: string;
  updated_at: string;
};

export type PrayerRequest = {
  id: string;
  name: string | null;
  is_anonymous: boolean;
  intention: string;
  category: PrayerCategory;
  author_id: string | null;
  status: PrayerStatus;
  pray_count: number;
  created_at: string;
};

export type Reflection = {
  id: string;
  title: string;
  gathering_date: string;
  scripture_ref: string | null;
  scripture_text: string | null;
  body: string;
  photo_urls: string[];
  led_by: string | null;
  author_id: string | null;
  created_at: string;
  updated_at: string;
};

export type DailyPrayer = {
  id: string;
  slug: string;
  title_en: string | null;
  title_ml: string | null;
  body_en: string | null;
  body_ml: string | null;
  category: PrayerKind;
  sort_order: number;
  created_at: string;
};

export type Notice = {
  id: string;
  title: string;
  description: string | null;
  poster_url: string | null;
  link_url: string | null;
  is_pinned: boolean;
  published_at: string;
  expires_at: string | null;
  author_id: string | null;
  created_at: string;
};

export type Alumnus = {
  id: string;
  full_name: string;
  photo_url: string | null;
  batch: string | null;
  branch: string | null;
  ministry: string;
  ministry_role: string | null;
  location: string | null;
  testimony: string | null;
  links: Record<string, string>;
  sort_order: number;
  created_at: string;
};

export type CoreTeam = {
  id: string;
  academic_year: string;
  is_current: boolean;
  theme: string | null;
  description: string | null;
  group_photo_url: string | null;
  created_at: string;
};

export type CoreTeamMember = {
  id: string;
  team_id: string;
  full_name: string;
  position: string;
  photo_url: string | null;
  branch: string | null;
  sort_order: number;
};

export type Blog = {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  body: string | null;
  media_type: MediaType;
  media_url: string | null;
  cover_url: string | null;
  tags: string[];
  status: BlogStatus;
  upvote_count: number;
  comment_count: number;
  created_at: string;
  updated_at: string;
};

export type BlogComment = {
  id: string;
  blog_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
};

/** Books uploaded from /admin/books. See supabase/migrations/002_books.sql. */
export type BookRecord = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  author: string | null;
  order_index: number;
  pages: number;
  aspect: number;
  page_urls: string[];
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  room: string;
  user_id: string;
  body: string;
  created_at: string;
};

/** Rows joined with their author profile, as the feed queries return them. */
export type WithAuthor<T> = T & {
  author: Pick<Profile, "id" | "full_name" | "avatar_url"> | null;
};

/**
 * postgrest-js requires a `Relationships` key on every table or the whole
 * schema fails its constraint and every query collapses to `never`.
 * We leave it empty and cast joined results to `WithAuthor<T>` at the call
 * site instead of hand-maintaining every foreign key here.
 */
type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile>;
      prayer_requests: Table<PrayerRequest>;
      reflections: Table<Reflection>;
      daily_prayers: Table<DailyPrayer>;
      notices: Table<Notice>;
      alumni: Table<Alumnus>;
      core_teams: Table<CoreTeam>;
      core_team_members: Table<CoreTeamMember>;
      blogs: Table<Blog>;
      blog_votes: Table<{ blog_id: string; user_id: string; created_at: string }>;
      blog_comments: Table<BlogComment>;
      books: Table<BookRecord>;
      chat_messages: Table<ChatMessage>;
    };
    Views: Record<string, never>;
    Functions: {
      pray_for: { Args: { request_id: string }; Returns: number };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      my_role: { Args: Record<string, never>; Returns: string };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
