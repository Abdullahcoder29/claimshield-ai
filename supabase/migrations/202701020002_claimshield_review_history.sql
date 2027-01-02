-- Opt-in review history stores metadata only. Original documents and extracted text are never stored.
create table if not exists public.claimshield_review_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 120),
  coverage integer not null check (coverage between 0 and 100),
  status text not null check (char_length(status) between 1 and 120),
  extracted_characters integer not null check (extracted_characters between 0 and 200000),
  finding_count integer not null check (finding_count between 0 and 100),
  created_at timestamptz not null default now()
);
create index if not exists claimshield_review_history_user_created_idx
  on public.claimshield_review_history (user_id, created_at desc);
alter table public.claimshield_review_history enable row level security;
revoke all on public.claimshield_review_history from public, anon;
grant select, insert, delete on public.claimshield_review_history to authenticated;
drop policy if exists "Users can view their own review history" on public.claimshield_review_history;
create policy "Users can view their own review history"
  on public.claimshield_review_history for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can save their own review history" on public.claimshield_review_history;
create policy "Users can save their own review history"
  on public.claimshield_review_history for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their own review history" on public.claimshield_review_history;
create policy "Users can delete their own review history"
  on public.claimshield_review_history for delete to authenticated
  using ((select auth.uid()) = user_id);
