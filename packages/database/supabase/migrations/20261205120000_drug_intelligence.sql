-- Drug intelligence reference schema for «Аптека врача».
-- FILE ONLY. Do not apply to production without an explicit request.
-- Clinical monograph tables are created empty. This migration does not invent INN, doses, or instructions.
-- Idempotent: CREATE ... IF NOT EXISTS, policies dropped and recreated, seeds ON CONFLICT DO NOTHING.
-- Service role bypasses RLS and is the only import writer. Authenticated users may SELECT reference rows
-- and may write only their own drug_user_state (favorites and recent registration numbers, no patient data).

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Sources and versions. A version row is inserted once and is not overwritten.
-- ---------------------------------------------------------------------------

create table if not exists public.drug_sources (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  status text not null check (status in ('connected', 'adapter-ready', 'blocked')),
  adapter_ready boolean not null default false,
  imported boolean not null default false,
  access text not null check (access in ('api', 'bulk-file', 'api-or-bulk', 'none-licensed')),
  endpoint text not null,
  license text not null,
  commercial_use text not null,
  language text not null,
  update_cadence text not null,
  holds text[] not null default '{}',
  not_held text[] not null default '{}',
  blocked_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_source_versions (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.drug_sources (id) on delete cascade,
  revision integer not null,
  created_at_source timestamptz,
  item_count integer not null default 0,
  note text,
  loaded_at timestamptz not null default now(),
  unique (source_id, revision)
);

create table if not exists public.drug_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title_ru text not null,
  sort_order integer not null,
  assignment_note text not null
);

-- Substance shell. The GRLS extract has no INN, so ETL does not insert rows here.
create table if not exists public.drugs (
  id uuid primary key default gen_random_uuid(),
  inn text,
  inn_normalized text,
  search_vector tsvector generated always as (
    to_tsvector('simple', coalesce(inn, '') || ' ' || coalesce(inn_normalized, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint drugs_inn_nonempty check (inn is null or length(btrim(inn)) > 0)
);

create unique index if not exists drugs_inn_normalized_uidx
  on public.drugs (inn_normalized)
  where inn_normalized is not null;

create index if not exists drugs_search_idx on public.drugs using gin (search_vector);

create table if not exists public.drug_manufacturers (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.drug_sources (id) on delete set null,
  name text not null,
  name_normalized text not null,
  country text,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_brands (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid references public.drugs (id) on delete set null,
  manufacturer_id uuid references public.drug_manufacturers (id) on delete set null,
  source_id uuid not null references public.drug_sources (id),
  registration_number text not null unique,
  trade_name text not null,
  trade_name_normalized text not null,
  search_vector tsvector generated always as (
    to_tsvector('simple', trade_name || ' ' || trade_name_normalized)
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists drug_brands_trade_norm_idx on public.drug_brands (trade_name_normalized);
create index if not exists drug_brands_search_idx on public.drug_brands using gin (search_vector);

create table if not exists public.drug_registrations (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.drug_brands (id) on delete cascade,
  source_id uuid not null references public.drug_sources (id),
  source_version_id uuid references public.drug_source_versions (id) on delete set null,
  registration_number text not null unique,
  trade_name text not null,
  trade_name_normalized text not null,
  registered_on text not null default '',
  ends_on text not null default '',
  registry_url text not null,
  search_vector tsvector generated always as (
    to_tsvector('simple', trade_name || ' ' || trade_name_normalized || ' ' || registration_number)
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists drug_registrations_trade_norm_idx
  on public.drug_registrations (trade_name_normalized);
create index if not exists drug_registrations_source_version_idx
  on public.drug_registrations (source_version_id);
create index if not exists drug_registrations_search_idx
  on public.drug_registrations using gin (search_vector);

-- Monograph tables. Empty until a licensed source is imported. No seed rows.
create table if not exists public.drug_ingredients (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  name text not null,
  strength_text text,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_forms (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  brand_id uuid references public.drug_brands (id) on delete set null,
  source_id uuid references public.drug_sources (id) on delete set null,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_dosages (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  form_id uuid references public.drug_forms (id) on delete set null,
  source_id uuid references public.drug_sources (id) on delete set null,
  dose_text text not null,
  route text,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_indications (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_contraindications (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_side_effects (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_interactions (
  id uuid primary key default gen_random_uuid(),
  drug_id_a uuid not null references public.drugs (id) on delete cascade,
  drug_id_b uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_pregnancy_data (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_lactation_data (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.drug_atc_codes (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid not null references public.drugs (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  atc_code text not null,
  created_at timestamptz not null default now(),
  unique (drug_id, atc_code)
);

create table if not exists public.drug_documents (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid references public.drugs (id) on delete cascade,
  brand_id uuid references public.drug_brands (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  title text not null,
  url text,
  body_text text,
  created_at timestamptz not null default now()
);

comment on column public.drug_documents.body_text is
  'Пусто в этой миграции. Коммерческие монографии и тексты инструкций сюда не копируются.';

create table if not exists public.drug_synonyms (
  id uuid primary key default gen_random_uuid(),
  drug_id uuid references public.drugs (id) on delete cascade,
  brand_id uuid references public.drug_brands (id) on delete cascade,
  source_id uuid references public.drug_sources (id) on delete set null,
  synonym text not null,
  synonym_normalized text not null,
  search_vector tsvector generated always as (
    to_tsvector('simple', synonym || ' ' || synonym_normalized)
  ) stored,
  created_at timestamptz not null default now(),
  constraint drug_synonyms_target_check check (drug_id is not null or brand_id is not null)
);

create index if not exists drug_synonyms_norm_idx on public.drug_synonyms (synonym_normalized);
create index if not exists drug_synonyms_search_idx on public.drug_synonyms using gin (search_vector);

create table if not exists public.drug_import_jobs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.drug_sources (id),
  source_version_id uuid references public.drug_source_versions (id) on delete set null,
  mode text not null check (mode in ('dry-run', 'apply')),
  status text not null check (status in ('running', 'succeeded', 'failed')),
  rows_seen integer not null default 0,
  rows_valid integer not null default 0,
  rows_inserted integer not null default 0,
  rows_updated integer not null default 0,
  rows_unchanged integer not null default 0,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists drug_import_jobs_source_started_idx
  on public.drug_import_jobs (source_id, started_at desc);

create table if not exists public.drug_change_history (
  id uuid primary key default gen_random_uuid(),
  source_version_id uuid references public.drug_source_versions (id) on delete set null,
  import_job_id uuid references public.drug_import_jobs (id) on delete set null,
  registration_number text not null,
  change_type text not null check (change_type in ('insert', 'update')),
  before_row jsonb,
  after_row jsonb,
  created_at timestamptz not null default now()
);

create index if not exists drug_change_history_number_idx
  on public.drug_change_history (registration_number, created_at desc);

-- Favorites and recent registration views. No patient, note, or clinical-history columns.
create table if not exists public.drug_user_state (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  registration_number text not null check (char_length(registration_number) between 3 and 80),
  kind text not null check (kind in ('favorite', 'recent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, registration_number, kind)
);

create index if not exists drug_user_state_user_idx
  on public.drug_user_state (user_id, created_at desc);

create or replace function public.drug_user_state_own_user()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is null then
    raise exception 'drug_user_state requires an authenticated user' using errcode = '42501';
  end if;
  new.user_id := auth.uid();
  return new;
end;
$$;

drop trigger if exists drug_user_state_own_user on public.drug_user_state;
create trigger drug_user_state_own_user
  before insert or update on public.drug_user_state
  for each row execute function public.drug_user_state_own_user();

drop trigger if exists drug_brands_set_updated_at on public.drug_brands;
create trigger drug_brands_set_updated_at
  before update on public.drug_brands
  for each row execute function public.set_updated_at();

drop trigger if exists drug_registrations_set_updated_at on public.drug_registrations;
create trigger drug_registrations_set_updated_at
  before update on public.drug_registrations
  for each row execute function public.set_updated_at();

drop trigger if exists drugs_set_updated_at on public.drugs;
create trigger drugs_set_updated_at
  before update on public.drugs
  for each row execute function public.set_updated_at();

drop trigger if exists drug_user_state_set_updated_at on public.drug_user_state;
create trigger drug_user_state_set_updated_at
  before update on public.drug_user_state
  for each row execute function public.set_updated_at();

-- Trigram indexes use whichever schema already holds pg_trgm.
do $$
declare
  trgm_ops text;
begin
  select n.nspname || '.gin_trgm_ops'
    into trgm_ops
  from pg_opclass c
  join pg_namespace n on n.oid = c.opcnamespace
  join pg_am am on am.oid = c.opcmethod
  where c.opcname = 'gin_trgm_ops' and am.amname = 'gin'
  limit 1;

  if trgm_ops is null then
    raise exception 'pg_trgm gin_trgm_ops is unavailable';
  end if;

  execute format(
    'create index if not exists drug_registrations_trade_trgm_idx on public.drug_registrations using gin (trade_name_normalized %s)',
    trgm_ops
  );
  execute format(
    'create index if not exists drug_brands_trade_trgm_idx on public.drug_brands using gin (trade_name_normalized %s)',
    trgm_ops
  );
  execute format(
    'create index if not exists drug_synonyms_synonym_trgm_idx on public.drug_synonyms using gin (synonym_normalized %s)',
    trgm_ops
  );
  execute format(
    'create index if not exists drugs_inn_trgm_idx on public.drugs using gin (inn_normalized %s)',
    trgm_ops
  );
end $$;

create or replace function public.normalize_drug_query(value text)
returns text
language sql
immutable
parallel safe
as $$
  select trim(
    regexp_replace(
      translate(lower(coalesce(value, '')), 'ё®™"''«»', 'е'),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

comment on function public.normalize_drug_query(text) is
  'Same fold as normalizeGrlsQuery: lower case, ё to е, dropped marks, collapsed spaces.';

-- Used when drug_registrations is loaded. The JSON search stays a linear scan until then.
create or replace function public.search_drug_registrations(query text)
returns table (
  registration_number text,
  trade_name text,
  registered_on text,
  ends_on text,
  status text,
  registry_url text,
  score real
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with q as (
    select public.normalize_drug_query(query) as n
  )
  select
    r.registration_number,
    r.trade_name,
    r.registered_on,
    r.ends_on,
    case
      when r.ends_on !~ '^\d{2}\.\d{2}\.\d{4}$' then 'unspecified'
      when to_date(r.ends_on, 'DD.MM.YYYY') < (timezone('Europe/Moscow', now()))::date then 'expired'
      else 'active'
    end as status,
    r.registry_url,
    case
      when replace(public.normalize_drug_query(r.registration_number), ' ', '') = replace(q.n, ' ', '') then 100
      when public.normalize_drug_query(r.trade_name) = q.n then 90
      when length(q.n) >= 2 and public.normalize_drug_query(r.trade_name) like q.n || '%' then 80
      when length(q.n) >= 3 and public.normalize_drug_query(r.trade_name) like '%' || q.n || '%' then 70
      else 0
    end::real as score
  from public.drug_registrations r
  cross join q
  where length(q.n) >= 2
    and (
      public.normalize_drug_query(r.trade_name) like '%' || q.n || '%'
      or replace(public.normalize_drug_query(r.registration_number), ' ', '') like '%' || replace(q.n, ' ', '') || '%'
      or r.search_vector @@ plainto_tsquery('simple', q.n)
    )
  order by score desc, r.trade_name, r.registration_number
  limit 40;
$$;

comment on function public.search_drug_registrations(text) is
  'Trigram-ready registration search. Returns identity fields only. Does not invent INN or doses.';

revoke all on function public.normalize_drug_query(text) from public;
revoke all on function public.search_drug_registrations(text) from public;
grant execute on function public.normalize_drug_query(text) to authenticated, service_role;
grant execute on function public.search_drug_registrations(text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.drug_sources enable row level security;
alter table public.drug_source_versions enable row level security;
alter table public.drug_categories enable row level security;
alter table public.drugs enable row level security;
alter table public.drug_manufacturers enable row level security;
alter table public.drug_brands enable row level security;
alter table public.drug_registrations enable row level security;
alter table public.drug_ingredients enable row level security;
alter table public.drug_forms enable row level security;
alter table public.drug_dosages enable row level security;
alter table public.drug_indications enable row level security;
alter table public.drug_contraindications enable row level security;
alter table public.drug_side_effects enable row level security;
alter table public.drug_interactions enable row level security;
alter table public.drug_pregnancy_data enable row level security;
alter table public.drug_lactation_data enable row level security;
alter table public.drug_atc_codes enable row level security;
alter table public.drug_documents enable row level security;
alter table public.drug_synonyms enable row level security;
alter table public.drug_import_jobs enable row level security;
alter table public.drug_change_history enable row level security;
alter table public.drug_user_state enable row level security;

do $$
declare
  ref_table text;
begin
  foreach ref_table in array array[
    'drug_sources',
    'drug_source_versions',
    'drug_categories',
    'drugs',
    'drug_manufacturers',
    'drug_brands',
    'drug_registrations',
    'drug_ingredients',
    'drug_forms',
    'drug_dosages',
    'drug_indications',
    'drug_contraindications',
    'drug_side_effects',
    'drug_interactions',
    'drug_pregnancy_data',
    'drug_lactation_data',
    'drug_atc_codes',
    'drug_documents',
    'drug_synonyms',
    'drug_import_jobs',
    'drug_change_history'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', ref_table || '_select_authenticated', ref_table);
    execute format(
      'create policy %I on public.%I for select to authenticated using (true)',
      ref_table || '_select_authenticated',
      ref_table
    );
    execute format('grant select on public.%I to authenticated', ref_table);
    execute format('grant all on public.%I to service_role', ref_table);
  end loop;
end $$;

drop policy if exists drug_user_state_select_own on public.drug_user_state;
create policy drug_user_state_select_own
  on public.drug_user_state
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists drug_user_state_insert_own on public.drug_user_state;
create policy drug_user_state_insert_own
  on public.drug_user_state
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists drug_user_state_update_own on public.drug_user_state;
create policy drug_user_state_update_own
  on public.drug_user_state
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists drug_user_state_delete_own on public.drug_user_state;
create policy drug_user_state_delete_own
  on public.drug_user_state
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.drug_user_state to authenticated;
grant all on public.drug_user_state to service_role;

-- ---------------------------------------------------------------------------
-- Seeds: sources and the 12 shelves. No drug monographs.
-- ---------------------------------------------------------------------------

insert into public.drug_sources (
  code, title, status, adapter_ready, imported, access, endpoint, license, commercial_use, language, update_cadence, holds, not_held, blocked_reason
) values
  (
    'grls',
    'ЕСНСИ, классификатор 26361 «Сведения ГРЛС для Единого сервиса ОПЦП»',
    'connected',
    true,
    true,
    'bulk-file',
    'https://esnsi.gosuslugi.ru/classifiers/26361',
    'Открытые идентификационные сведения. Локальный файл: номер, торговое название, даты.',
    'Только идентификация удостоверения. Инструкции и МНН этой выгрузкой не передаются.',
    'ru',
    'Файл фиксированной ревизии. Архив инструкций не скачивается.',
    array['tradeName', 'registrationNumber', 'registeredOn', 'endsOn'],
    array['inn', 'dosageForm', 'manufacturer', 'indications', 'pregnancy', 'lactation', 'interactions', 'dose'],
    null
  ),
  (
    'rls',
    'РЛС (rlsnet.ru)',
    'blocked',
    true,
    false,
    'none-licensed',
    'https://www.rlsnet.ru',
    'Коммерческая база. Лицензия на импорт монографий не получена.',
    'Без договора с правообладателем загрузка запрещена.',
    'ru',
    'Не подключено.',
    array[]::text[],
    array['monograph'],
    'license'
  ),
  (
    'zhnvlp',
    'Реестр предельных отпускных цен ЖНВЛП',
    'adapter-ready',
    true,
    false,
    'bulk-file',
    'https://grls.minzdrav.gov.ru/PriceLims.aspx',
    'Государственный реестр цен. Строки цен в этот релиз не загружались.',
    'Цены можно подключить отдельной открытой выгрузкой.',
    'ru',
    'Автозагрузки нет.',
    array[]::text[],
    array['price'],
    null
  ),
  (
    'eaeu',
    'Реестр лекарственных средств ЕАЭС',
    'adapter-ready',
    true,
    false,
    'bulk-file',
    'https://eec.eaeunion.org/',
    'Межгосударственный реестр. Локальная копия не клалась.',
    'Сопоставление с торговыми названиями РФ не выдумано.',
    'ru',
    'Автозагрузки нет.',
    array[]::text[],
    array['registration'],
    null
  ),
  (
    'openfda',
    'openFDA drug labels',
    'adapter-ready',
    true,
    false,
    'api-or-bulk',
    'https://open.fda.gov/apis/drug/label/',
    'Public domain: работы правительства США.',
    'Файл в этот релиз не импортирован. Соответствие торговым названиям РФ не строится.',
    'en',
    'Публичные выгрузки openFDA. У нас не подключено.',
    array[]::text[],
    array['usLabel'],
    null
  ),
  (
    'dailymed',
    'DailyMed SPL',
    'adapter-ready',
    true,
    false,
    'bulk-file',
    'https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-drug-labels.cfm',
    'Public domain: NLM/NIH Structured Product Labels.',
    'SPL в репозиторий не загружался.',
    'en',
    'Периодические bulk SPL. Автозагрузки нет.',
    array[]::text[],
    array['spl'],
    null
  ),
  (
    'ema',
    'EMA medicines',
    'adapter-ready',
    true,
    false,
    'bulk-file',
    'https://www.ema.europa.eu/en/medicines',
    'Материалы EMA, условия повторного использования EMA.',
    'В продукт не загружено.',
    'en',
    'Автозагрузки нет.',
    array[]::text[],
    array['epar'],
    null
  ),
  (
    'who_atc',
    'WHO ATC/DDD Index',
    'adapter-ready',
    true,
    false,
    'bulk-file',
    'https://www.whocc.no/atc_ddd_index/',
    'Индекс WHO Collaborating Centre. Распространение ограничено условиями центра.',
    'Коды препаратам не проставлены.',
    'en',
    'Автозагрузки нет.',
    array[]::text[],
    array['atc', 'ddd'],
    null
  ),
  (
    'pubmed',
    'PubMed / NCBI E-utilities',
    'adapter-ready',
    true,
    false,
    'api',
    'https://eutils.ncbi.nlm.nih.gov',
    'Рефераты NCBI по условиям NLM. Полные тексты статей не копируются.',
    'В таблицы аптеки не загружено.',
    'en',
    'В аптеку не залит.',
    array[]::text[],
    array['abstract'],
    null
  ),
  (
    'cochrane',
    'Cochrane Library',
    'blocked',
    true,
    false,
    'none-licensed',
    'https://www.cochranelibrary.com',
    'Подписка и лицензия Cochrane. Импорт обзоров не разрешён.',
    'Без лицензии загрузка запрещена.',
    'en',
    'Не подключено.',
    array[]::text[],
    array['review'],
    'license'
  )
on conflict (code) do nothing;

insert into public.drug_categories (code, title_ru, sort_order, assignment_note) values
  ('obstetrics', 'Акушерство', 1, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('gynecology', 'Гинекология', 2, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('reproductive', 'Репродуктивная медицина', 3, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('endocrine_gyn', 'Гинекологическая эндокринология', 4, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('breast', 'Молочная железа', 5, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('urogynecology', 'Урогинекология', 6, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('gyn_oncology', 'Онкогинекология', 7, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('antibacterial', 'Антибактериальные', 8, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('analgesia', 'Обезболивание', 9, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('emergency', 'Неотложная помощь', 10, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('vitamins', 'Витамины', 11, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.'),
  ('hormones', 'Гормоны', 12, 'Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.')
on conflict (code) do nothing;

-- DOWN (reversible, not executed)
-- drop function if exists public.search_drug_registrations(text);
-- drop function if exists public.normalize_drug_query(text);
-- drop function if exists public.drug_user_state_own_user();
-- drop table if exists public.drug_user_state;
-- drop table if exists public.drug_change_history;
-- drop table if exists public.drug_import_jobs;
-- drop table if exists public.drug_synonyms;
-- drop table if exists public.drug_documents;
-- drop table if exists public.drug_atc_codes;
-- drop table if exists public.drug_lactation_data;
-- drop table if exists public.drug_pregnancy_data;
-- drop table if exists public.drug_interactions;
-- drop table if exists public.drug_side_effects;
-- drop table if exists public.drug_contraindications;
-- drop table if exists public.drug_indications;
-- drop table if exists public.drug_dosages;
-- drop table if exists public.drug_forms;
-- drop table if exists public.drug_ingredients;
-- drop table if exists public.drug_registrations;
-- drop table if exists public.drug_brands;
-- drop table if exists public.drug_manufacturers;
-- drop table if exists public.drugs;
-- drop table if exists public.drug_categories;
-- drop table if exists public.drug_source_versions;
-- drop table if exists public.drug_sources;
