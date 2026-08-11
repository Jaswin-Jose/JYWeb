"use client";

import { useMemo, useState } from "react";
import type { DailyPrayer, PrayerKind } from "@/lib/types";

type Lang = "both" | "ml" | "en";

const KIND_LABEL: Record<PrayerKind, string> = {
  daily: "Everyday",
  morning: "Morning",
  night: "Night",
  marian: "Marian",
  eucharistic: "Eucharistic",
  seasonal: "Seasonal",
};

export function PrayerBook({ prayers }: { prayers: DailyPrayer[] }) {
  const [lang, setLang] = useState<Lang>("both");
  const [kind, setKind] = useState<PrayerKind | "all">("all");

  const kinds = useMemo(
    () => Array.from(new Set(prayers.map((p) => p.category))),
    [prayers],
  );

  const shown = useMemo(
    () => (kind === "all" ? prayers : prayers.filter((p) => p.category === kind)),
    [prayers, kind],
  );

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-1 rounded-full bg-sunk p-1">
          {(
            [
              ["both", "Both"],
              ["ml", "മലയാളം"],
              ["en", "English"],
            ] as [Lang, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setLang(value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                lang === value
                  ? "bg-elevated text-maroon shadow-soft"
                  : "text-muted hover:text-ink"
              } ${value === "ml" ? "malayalam" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>

        {kinds.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            <FilterChip active={kind === "all"} onClick={() => setKind("all")}>
              All
            </FilterChip>
            {kinds.map((k) => (
              <FilterChip
                key={k}
                active={kind === k}
                onClick={() => setKind(k)}
              >
                {KIND_LABEL[k] ?? k}
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-6">
        {shown.map((prayer) => (
          <PrayerEntry key={prayer.id} prayer={prayer} lang={lang} />
        ))}
      </div>
    </>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`chip transition-colors ${
        active
          ? "bg-maroon text-white"
          : "bg-sunk text-muted hover:bg-maroon-wash hover:text-maroon"
      }`}
    >
      {children}
    </button>
  );
}

function PrayerEntry({ prayer, lang }: { prayer: DailyPrayer; lang: Lang }) {
  const hasMl = Boolean(prayer.body_ml);
  const hasEn = Boolean(prayer.body_en);

  // "Both" degrades gracefully: a prayer we only have in one language still
  // shows that language rather than an empty column.
  const showMl = hasMl && (lang === "both" || lang === "ml" || !hasEn);
  const showEn = hasEn && (lang === "both" || lang === "en" || !hasMl);
  const twoUp = showMl && showEn;

  return (
    <article className="card overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 border-b border-line bg-sunk px-6 py-4">
        <h2 className="font-serif text-xl font-semibold">
          {prayer.title_en ?? prayer.title_ml}
        </h2>
        {prayer.title_ml && prayer.title_en && (
          <span className="malayalam text-base text-muted">
            {prayer.title_ml}
          </span>
        )}
        <span className="chip ml-auto bg-gold-wash text-gold">
          {KIND_LABEL[prayer.category] ?? prayer.category}
        </span>
      </header>

      <div
        className={`grid gap-x-10 gap-y-8 px-6 py-6 ${twoUp ? "md:grid-cols-2" : ""}`}
      >
        {showMl && (
          <div>
            {twoUp && <p className="eyebrow mb-2.5">മലയാളം</p>}
            <p className="malayalam whitespace-pre-line text-[1.02rem] text-ink">
              {prayer.body_ml}
            </p>
          </div>
        )}

        {showEn && (
          <div className={twoUp ? "md:border-l md:border-line md:pl-10" : ""}>
            {twoUp && <p className="eyebrow mb-2.5">English</p>}
            <p className="whitespace-pre-line leading-[1.8] text-ink">
              {prayer.body_en}
            </p>
          </div>
        )}
      </div>

      {((!hasMl && lang === "ml") || (!hasEn && lang === "en")) && (
        <p className="border-t border-line px-6 py-3 text-xs text-subtle">
          This prayer isn&apos;t available in{" "}
          {lang === "ml" ? "Malayalam" : "English"} yet — showing what we have.
        </p>
      )}
    </article>
  );
}
