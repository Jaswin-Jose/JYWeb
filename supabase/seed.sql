-- ============================================================================
-- Optional starter content.
-- Run AFTER schema.sql, in the Supabase SQL Editor.
--
-- Seeds only the daily prayers (the traditional texts every unit uses) plus a
-- couple of example rows so each page has something to show. Everything else —
-- reflections, notices, alumni, core teams — is yours to fill in from /admin.
--
-- Idempotent: re-running updates rather than duplicating.
-- ============================================================================

insert into public.daily_prayers
  (slug, title_en, title_ml, body_en, body_ml, category, sort_order)
values
  (
    'sign-of-the-cross',
    'Sign of the Cross',
    'കുരിശടയാളം',
    'In the name of the Father, and of the Son, and of the Holy Spirit. Amen.',
    'പിതാവിന്റെയും പുത്രന്റെയും പരിശുദ്ധാത്മാവിന്റെയും നാമത്തിൽ. ആമ്മേൻ.',
    'daily',
    10
  ),
  (
    'our-father',
    'Our Father',
    'സ്വർഗ്ഗസ്ഥനായ ഞങ്ങളുടെ പിതാവേ',
    E'Our Father, who art in heaven,\nhallowed be thy name;\nthy kingdom come;\nthy will be done on earth as it is in heaven.\n\nGive us this day our daily bread;\nand forgive us our trespasses\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
    E'സ്വർഗ്ഗസ്ഥനായ ഞങ്ങളുടെ പിതാവേ,\nഅങ്ങയുടെ നാമം പൂജിതമാകണമേ.\nഅങ്ങയുടെ രാജ്യം വരണമേ.\nഅങ്ങയുടെ തിരുമനസ്സ് സ്വർഗ്ഗത്തിലെപ്പോലെ ഭൂമിയിലുമാകണമേ.\n\nഅന്നന്നു വേണ്ട ആഹാരം ഇന്നു ഞങ്ങൾക്കു തരണമേ.\nഞങ്ങളോടു തെറ്റു ചെയ്യുന്നവരോടു ഞങ്ങൾ ക്ഷമിക്കുന്നതുപോലെ\nഞങ്ങളുടെ തെറ്റുകൾ ഞങ്ങളോടും ക്ഷമിക്കണമേ.\nഞങ്ങളെ പ്രലോഭനത്തിൽ ഉൾപ്പെടുത്തരുതേ,\nതിന്മയിൽ നിന്നു ഞങ്ങളെ രക്ഷിക്കണമേ. ആമ്മേൻ.',
    'daily',
    20
  ),
  (
    'hail-mary',
    'Hail Mary',
    'നന്മ നിറഞ്ഞ മറിയമേ',
    E'Hail Mary, full of grace, the Lord is with thee.\nBlessed art thou amongst women,\nand blessed is the fruit of thy womb, Jesus.\n\nHoly Mary, Mother of God,\npray for us sinners,\nnow and at the hour of our death. Amen.',
    E'നന്മ നിറഞ്ഞ മറിയമേ, സ്വസ്തി.\nകർത്താവു നിന്നോടുകൂടെ.\nസ്ത്രീകളിൽ നീ അനുഗൃഹീതയാകുന്നു.\nനിന്റെ ഉദരഫലമായ ഈശോ അനുഗൃഹീതനാകുന്നു.\n\nപരിശുദ്ധ മറിയമേ, ദൈവമാതാവേ,\nപാപികളായ ഞങ്ങൾക്കുവേണ്ടി\nഇപ്പോഴും ഞങ്ങളുടെ മരണസമയത്തും അപേക്ഷിക്കണമേ. ആമ്മേൻ.',
    'marian',
    30
  ),
  (
    'glory-be',
    'Glory Be',
    'ത്രിത്വസ്തുതി',
    E'Glory be to the Father, and to the Son, and to the Holy Spirit;\nas it was in the beginning, is now, and ever shall be,\nworld without end. Amen.',
    E'പിതാവിനും പുത്രനും പരിശുദ്ധാത്മാവിനും സ്തുതി.\nആദിയിലേപ്പോലെ ഇപ്പോഴും എപ്പോഴും\nഎന്നേക്കും ആമ്മേൻ.',
    'daily',
    40
  ),
  (
    'morning-offering',
    'Morning Offering',
    'പ്രഭാത സമർപ്പണം',
    E'O Jesus, through the Immaculate Heart of Mary,\nI offer you my prayers, works, joys and sufferings of this day,\nfor all the intentions of your Sacred Heart.\n\nTake this day, Lord — my studies, my friendships, my failures —\nand make something of it for your glory. Amen.',
    E'ഈശോയേ, പരിശുദ്ധ മറിയത്തിന്റെ വിമലഹൃദയം വഴിയായി\nഈ ദിവസത്തെ എന്റെ പ്രാർത്ഥനകളും പ്രവൃത്തികളും\nസന്തോഷങ്ങളും സഹനങ്ങളും\nഅങ്ങയുടെ തിരുഹൃദയത്തിന്റെ നിയോഗങ്ങൾക്കായി ഞാൻ സമർപ്പിക്കുന്നു. ആമ്മേൻ.',
    'morning',
    50
  ),
  (
    'prayer-to-the-holy-spirit',
    'Prayer to the Holy Spirit',
    'പരിശുദ്ധാത്മാവിനോടുള്ള പ്രാർത്ഥന',
    E'Come, Holy Spirit, fill the hearts of your faithful\nand kindle in them the fire of your love.\n\nSend forth your Spirit and they shall be created,\nand you shall renew the face of the earth.',
    E'പരിശുദ്ധാത്മാവേ, വരണമേ.\nഅങ്ങയുടെ വിശ്വാസികളുടെ ഹൃദയങ്ങളെ നിറയ്ക്കണമേ.\nഅങ്ങയുടെ സ്നേഹാഗ്നി അവരിൽ ജ്വലിപ്പിക്കണമേ.',
    'daily',
    60
  ),
  (
    'act-of-contrition',
    'Act of Contrition',
    'മനസ്താപ പ്രകരണം',
    E'O my God, I am heartily sorry for having offended you,\nand I detest all my sins because of your just punishments,\nbut most of all because they offend you, my God,\nwho are all good and deserving of all my love.\n\nI firmly resolve, with the help of your grace,\nto sin no more and to avoid the near occasions of sin. Amen.',
    null,
    'night',
    70
  ),
  (
    'night-prayer',
    'Night Prayer',
    'രാത്രി പ്രാർത്ഥന',
    E'Lord, before I sleep, I give you this day.\nWhat was good in it, thank you.\nWhat I got wrong, forgive me.\nWhat I could not carry, I leave with you.\n\nWatch over this campus tonight, and over everyone I love. Amen.',
    E'കർത്താവേ, ഉറങ്ങുന്നതിനു മുൻപ് ഈ ദിവസം ഞാൻ അങ്ങേക്കു സമർപ്പിക്കുന്നു.\nഇതിൽ നല്ലതായതിനു നന്ദി.\nഞാൻ തെറ്റിയതിനു ക്ഷമിക്കണമേ.\nഎനിക്കു വഹിക്കാനാവാത്തത് അങ്ങയുടെ പക്കൽ ഞാൻ വയ്ക്കുന്നു. ആമ്മേൻ.',
    'night',
    80
  ),
  (
    'jesus-youth-prayer',
    'Jesus Youth Prayer',
    null,
    E'Lord Jesus, you have called us by name and made us your own.\nMake us young people who know you, love you and make you known.\n\nGive us hearts on fire for the Word,\nhands ready for the poor,\nand friendships that carry each other to you.\n\nMary, our Mother, walk with us. Amen.',
    null,
    'daily',
    90
  )
on conflict (slug) do update set
  title_en   = excluded.title_en,
  title_ml   = excluded.title_ml,
  body_en    = excluded.body_en,
  body_ml    = excluded.body_ml,
  category   = excluded.category,
  sort_order = excluded.sort_order;


-- A couple of example intentions so the prayer wall isn't bare on day one.
-- Delete these from /admin/prayer-wall once real ones come in.
insert into public.prayer_requests (name, is_anonymous, intention, category)
select * from (values
  (
    null::text, true,
    'Please pray for my mother, who has her surgery this Friday. She is frightened and so am I.',
    'healing'
  ),
  (
    'Anu'::text, false,
    'Thanksgiving — I got through my semester exams. I really did not think I would. Thank you for praying with me.',
    'thanksgiving'
  )
) as v(name, is_anonymous, intention, category)
where not exists (select 1 from public.prayer_requests);


-- An empty current core team, so /core-team has a shape to fill in.
insert into public.core_teams (academic_year, is_current, theme, description)
values (
  '2025–26',
  true,
  'Rooted and built up in him',
  'Add your team members from Admin → Core Team.'
)
on conflict (academic_year) do nothing;
