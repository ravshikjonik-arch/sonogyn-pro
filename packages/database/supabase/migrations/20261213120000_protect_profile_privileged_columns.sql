-- Prevent privilege/billing self-escalation on public.profiles.
--
-- profiles_update_self allows a user to UPDATE their own row. RLS cannot restrict
-- *which columns* change, so a client could set role='admin' or subscription_tier='pro'.
-- This BEFORE UPDATE trigger keeps privileged columns immutable for self-service updates.
--
-- Columns checked against 20260208100000_saas_platform_core.sql:
-- role, subscription_tier, subscription_expires_at, stripe_customer_id, trial_ends_at.
-- An earlier trigger trg_guard_profiles_sensitive already rejects the same changes.
-- This one rewrites them back so a normal profile save is not rejected with them.

create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service-role / server contexts have no auth.uid(); admins are explicitly trusted.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  new.role := old.role;
  new.subscription_tier := old.subscription_tier;
  new.subscription_expires_at := old.subscription_expires_at;
  new.stripe_customer_id := old.stripe_customer_id;
  new.trial_ends_at := old.trial_ends_at;
  return new;
end;
$$;

drop trigger if exists protect_profile_privileged_columns on public.profiles;
create trigger protect_profile_privileged_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_privileged_columns();

comment on function public.protect_profile_privileged_columns() is
  'Keeps role/subscription/stripe columns immutable for self-service profile updates; service-role and admins bypass.';
