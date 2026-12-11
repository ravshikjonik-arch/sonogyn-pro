-- Отказ от служебных сообщений о курсе и шаге профиля.
-- Письма для входа сюда не входят. Адрес — контакт врача, не данные пациента.

create table if not exists public.email_opt_outs (
  email_normalized text primary key,
  created_at timestamptz not null default now()
);

comment on table public.email_opt_outs is
  'Адреса, отказавшиеся от писем, SMS и Telegram о курсе и шаге профиля. Не пациенты. Не письма входа.';

alter table public.email_opt_outs enable row level security;

revoke all on table public.email_opt_outs from public, anon, authenticated;
grant select, insert, update on table public.email_opt_outs to service_role;
