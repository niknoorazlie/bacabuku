-- Tambahan untuk ciri Refleksi AI. Jalankan sekali dalam SQL Editor.
alter table public.books add column if not exists ai_reflection text check (char_length(ai_reflection) <= 5000);
alter table public.books add column if not exists ai_reflected_at timestamptz;
grant select, insert, update, delete on public.books to authenticated;
