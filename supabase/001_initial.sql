create extension if not exists pgcrypto;

create table if not exists letters (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('text', 'voice')),
  content_text text,
  audio_path text,
  audio_mime_type text,
  audio_duration_seconds integer check (
    audio_duration_seconds is null
    or audio_duration_seconds between 0 and 200
  ),
  recipient_name text check (
    recipient_name is null
    or char_length(recipient_name) <= 100
  ),
  destination text not null check (destination in ('wall', 'nowhere')),
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz,
  constraint content_matches_type check (
    (
      type = 'text'
      and content_text is not null
      and char_length(content_text) between 1 and 4000
      and audio_path is null
      and audio_mime_type is null
    )
    or
    (
      type = 'voice'
      and audio_path is not null
      and content_text is null
      and audio_mime_type in ('audio/webm', 'audio/mp4', 'audio/ogg')
    )
  )
);

create index if not exists idx_letters_wall_status_created
  on letters (destination, status, created_at desc);

create or replace function set_letter_insert_status()
returns trigger as $$
begin
  if new.destination = 'wall' then
    new.status := 'pending';
    new.reviewed_at := null;
  else
    new.status := 'approved';
    new.reviewed_at := now();
  end if;

  new.updated_at := now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_set_letter_insert_status on letters;

create trigger trg_set_letter_insert_status
before insert on letters
for each row execute function set_letter_insert_status();

alter table letters enable row level security;

drop policy if exists "public insert letters" on letters;
drop policy if exists "public read approved wall letters" on letters;

create policy "public insert letters"
on letters for insert
to anon
with check (destination in ('wall', 'nowhere'));

create policy "public read approved wall letters"
on letters for select
to anon
using (destination = 'wall' and status = 'approved');

-- Create a private Supabase Storage bucket named "voice-letters".
-- The app writes and reads audio with SUPABASE_SERVICE_ROLE_KEY from server routes,
-- so no public Storage policies are required.
