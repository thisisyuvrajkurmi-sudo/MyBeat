-- Change YOUR_EMAIL@example.com (in both places below) to your admin email, then Run.
create table songs (
  id bigint generated always as identity primary key,
  title text not null,
  lyrics text not null,
  created_at timestamptz not null default now()
);
alter table songs enable row level security;

create policy "anyone can read" on songs for select using (true);

create policy "only admin can change" on songs for all to authenticated
using ((auth.jwt() ->> 'email') = lower('YOUR_EMAIL@example.com'))
with check ((auth.jwt() ->> 'email') = lower('YOUR_EMAIL@example.com'));
