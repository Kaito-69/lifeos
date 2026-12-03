
create table if not exists public.lifeos_data (
    user_id uuid primary key
        references auth.users(id)
        on delete cascade,

    payload jsonb not null
        default '{}'::jsonb,

    updated_at timestamptz not null
        default now()
);

alter table public.lifeos_data
enable row level security;

revoke all on public.lifeos_data from anon;

grant select, insert, update, delete
on public.lifeos_data
to authenticated;

drop policy if exists "lifeos_select_own"
on public.lifeos_data;

create policy "lifeos_select_own"
on public.lifeos_data
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "lifeos_insert_own"
on public.lifeos_data;

create policy "lifeos_insert_own"
on public.lifeos_data
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "lifeos_update_own"
on public.lifeos_data;

create policy "lifeos_update_own"
on public.lifeos_data
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "lifeos_delete_own"
on public.lifeos_data;

create policy "lifeos_delete_own"
on public.lifeos_data
for delete
to authenticated
using (auth.uid() = user_id);
