-- BacaBuku: jadual buku, satu baris setiap buku, dimiliki oleh seorang pengguna.
-- Jalankan sekali dalam Supabase: SQL Editor > New query > tampal > Run.

create table if not exists public.books (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 200),
  author      text check (char_length(author) <= 200),
  type        text not null default 'buku' check (type in ('buku','ebook')),
  status      text not null default 'akan' check (status in ('akan','sedang','telah')),
  last_page   integer not null default 0 check (last_page >= 0),
  total_pages integer not null default 0 check (total_pages >= 0),
  notes       text check (char_length(notes) <= 20000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  finished_at timestamptz,
  ai_reflection   text check (char_length(ai_reflection) <= 5000),
  ai_reflected_at timestamptz,
  category    text not null default 'umum' check (category in ('kisah_hidup','motivasi','bisnes','pelaburan','teknologi','umum','lain'))
);

create index if not exists books_user_updated on public.books (user_id, updated_at desc);

-- Benarkan pengguna yang log masuk menggunakan jadual ini (RLS di bawah tetap menapis baris).
grant select, insert, update, delete on public.books to authenticated;
revoke all on public.books from anon;

-- Setiap pengguna hanya boleh melihat dan mengubah buku miliknya sendiri.
alter table public.books enable row level security;

drop policy if exists "baca buku sendiri"   on public.books;
drop policy if exists "tambah buku sendiri" on public.books;
drop policy if exists "ubah buku sendiri"   on public.books;
drop policy if exists "padam buku sendiri"  on public.books;

create policy "baca buku sendiri"   on public.books for select using (auth.uid() = user_id);
create policy "tambah buku sendiri" on public.books for insert with check (auth.uid() = user_id);
create policy "ubah buku sendiri"   on public.books for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "padam buku sendiri"  on public.books for delete using (auth.uid() = user_id);

-- Kemas kini serentak antara peranti (pilihan, tetapi disyorkan).
do $$ begin
  alter publication supabase_realtime add table public.books;
exception when duplicate_object then null; end $$;
