-- Учебные таблицы Academy. Пациентских полей нет.
-- Файл только в репозитории: этот коммит его к базе не применяет.

create table if not exists public.education_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organization text not null default '',
  year integer,
  version text not null default '',
  issued_on date,
  url text,
  license text not null default '',
  review_status text not null default 'draft'
    check (review_status in ('draft', 'in_review', 'approved', 'retired')),
  created_at timestamptz not null default now()
);

create table if not exists public.education_competencies (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title_ru text not null,
  domain text not null
    check (domain in ('orads', 'birads_us', 'birads_mmg', 'tirads', 'fmf', 'iota', 'figo', 'lymph', 'physics'))
);

create table if not exists public.education_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.course_lessons (id) on delete set null,
  competency_id uuid references public.education_competencies (id) on delete set null,
  kind text not null check (kind in ('mcq', 'match', 'image')),
  stem text not null,
  explanation text not null,
  source_id uuid references public.education_sources (id),
  review_status text not null default 'draft'
    check (review_status in ('draft', 'in_review', 'approved', 'retired')),
  created_at timestamptz not null default now()
);

create table if not exists public.education_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.education_questions (id) on delete cascade,
  body text not null,
  is_correct boolean not null default false,
  match_key text,
  sort_order integer not null default 0
);

create table if not exists public.learning_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.education_questions (id) on delete cascade,
  selected text not null default '',
  correct boolean not null,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  competency_id uuid not null references public.education_competencies (id) on delete cascade,
  attempts integer not null default 0 check (attempts >= 0),
  correct integer not null default 0 check (correct >= 0),
  last_at timestamptz not null default now(),
  primary key (user_id, competency_id)
);

create table if not exists public.learning_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.education_questions (id) on delete cascade,
  due timestamptz not null,
  fsrs jsonb not null,
  updated_at timestamptz not null default now(),
  unique (user_id, question_id)
);

create index if not exists idx_learning_cards_due on public.learning_cards (user_id, due);

create table if not exists public.learning_reviews (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.learning_cards (id) on delete cascade,
  rating smallint not null check (rating between 1 and 4),
  reviewed_at timestamptz not null default now()
);

create table if not exists public.learning_bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('lesson', 'question', 'scenario', 'path_step')),
  target_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

insert into public.education_competencies (code, title_ru, domain)
values
  ('orads-us', 'Стратификация O-RADS US', 'orads'),
  ('birads-us', 'Стратификация BI-RADS US', 'birads_us'),
  ('birads-mmg', 'Стратификация BI-RADS ММГ', 'birads_mmg'),
  ('tirads', 'Стратификация TI-RADS', 'tirads'),
  ('fmf', 'Скрининг FMF', 'fmf'),
  ('iota', 'Термины IOTA', 'iota'),
  ('figo-myoma', 'Топография FIGO', 'figo'),
  ('lymph-node', 'Описание лимфоузла', 'lymph'),
  ('us-physics', 'Физика ультразвука', 'physics')
on conflict (code) do nothing;

alter table public.education_sources enable row level security;
alter table public.education_competencies enable row level security;
alter table public.education_questions enable row level security;
alter table public.education_answers enable row level security;
alter table public.learning_attempts enable row level security;
alter table public.learning_progress enable row level security;
alter table public.learning_cards enable row level security;
alter table public.learning_reviews enable row level security;
alter table public.learning_bookmarks enable row level security;

create policy education_sources_read on public.education_sources
  for select to authenticated
  using (review_status = 'approved' or public.is_author_or_admin());

create policy education_sources_write on public.education_sources
  for all to authenticated
  using (public.is_author_or_admin())
  with check (public.is_author_or_admin());

create policy education_competencies_read on public.education_competencies
  for select to authenticated
  using (true);

create policy education_competencies_write on public.education_competencies
  for all to authenticated
  using (public.is_author_or_admin())
  with check (public.is_author_or_admin());

create policy education_questions_read on public.education_questions
  for select to authenticated
  using (review_status = 'approved' or public.is_author_or_admin());

create policy education_questions_write on public.education_questions
  for all to authenticated
  using (public.is_author_or_admin())
  with check (public.is_author_or_admin());

create policy education_answers_read on public.education_answers
  for select to authenticated
  using (
    exists (
      select 1
      from public.education_questions q
      where q.id = education_answers.question_id
        and (q.review_status = 'approved' or public.is_author_or_admin())
    )
  );

create policy education_answers_write on public.education_answers
  for all to authenticated
  using (public.is_author_or_admin())
  with check (public.is_author_or_admin());

create policy learning_attempts_own on public.learning_attempts
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy learning_progress_own on public.learning_progress
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy learning_cards_own on public.learning_cards
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy learning_reviews_own on public.learning_reviews
  for all to authenticated
  using (
    exists (
      select 1
      from public.learning_cards c
      where c.id = learning_reviews.card_id
        and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.learning_cards c
      where c.id = learning_reviews.card_id
        and c.user_id = auth.uid()
    )
  );

create policy learning_bookmarks_own on public.learning_bookmarks
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on public.education_sources to authenticated;
grant select, insert, update, delete on public.education_competencies to authenticated;
grant select, insert, update, delete on public.education_questions to authenticated;
grant select, insert, update, delete on public.education_answers to authenticated;
grant select, insert, update, delete on public.learning_attempts to authenticated;
grant select, insert, update, delete on public.learning_progress to authenticated;
grant select, insert, update, delete on public.learning_cards to authenticated;
grant select, insert, update, delete on public.learning_reviews to authenticated;
grant select, insert, update, delete on public.learning_bookmarks to authenticated;
