-- Tambahan untuk ciri Kategori buku. Jalankan sekali dalam SQL Editor.
-- Buku sedia ada akan diletak dalam kategori "Umum".
alter table public.books add column if not exists category text not null default 'umum';
alter table public.books drop constraint if exists books_category_check;
alter table public.books add constraint books_category_check
  check (category in ('kisah_hidup','motivasi','bisnes','pelaburan','teknologi','umum','lain'));
grant select, insert, update, delete on public.books to authenticated;
-- Muat semula skema API supaya lajur baharu dikenali serta-merta.
notify pgrst, 'reload schema';
