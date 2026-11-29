# BacaBuku

Aplikasi web untuk merekod buku dan ebook: **akan dibaca**, **sedang dibaca**, **telah dibaca**, dengan catatan dan muka surat terakhir. Setiap pengguna mendaftar dengan e-mel dan hanya melihat rak bukunya sendiri.

Ia halaman statik (HTML + JavaScript) dengan [Supabase](https://supabase.com) untuk akaun dan pangkalan data. Kedua-duanya percuma untuk penggunaan biasa.

## Fail

| Fail | Kegunaan |
|---|---|
| `index.html` | Keseluruhan aplikasi |
| `config.js` | URL dan kunci anon Supabase anda |
| `supabase/schema.sql` | Jadual `books` dan peraturan keselamatan (RLS) |
| `supabase/migrations_002_refleksi_ai.sql` | Lajur tambahan untuk Refleksi AI (untuk projek yang sudah wujud) |
| `supabase/migrations_003_kategori.sql` | Lajur kategori buku (untuk projek yang sudah wujud) |
| `supabase/functions/refleksi/index.ts` | Fungsi pelayan yang memanggil OpenAI |
| `img/` | Logo dan ikon |

## Persediaan (sekali sahaja, lebih kurang 10 minit)

1. **Supabase**
   1. Daftar di supabase.com dan cipta projek baharu (pilih rantau Singapore).
   2. Buka **SQL Editor**, tampal isi `supabase/schema.sql`, tekan **Run**.
   3. Buka **Project Settings > API**. Salin **Project URL** dan kunci **anon public** ke dalam `config.js`.
   4. Buka **Authentication > URL Configuration**. Letak alamat laman anda (contoh `https://mychapter.my/`) dalam **Site URL** dan **Redirect URLs**, supaya pautan pengesahan e-mel kembali ke laman anda.

2. **Hos di GitHub Pages**
   1. Muat naik semua fail ke repo `bacabuku`.
   2. Repo > **Settings > Pages** > Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
   3. Laman akan tersedia di `https://<nama-pengguna>.github.io/bacabuku/` dalam beberapa minit.

   Netlify atau Vercel juga boleh: sambungkan repo, tiada langkah build diperlukan.

## Refleksi AI (OpenAI)

Butang **Refleksi AI** pada setiap buku menghantar catatan buku itu ke OpenAI dan menyimpan refleksi ringkas. Kunci OpenAI disimpan di pelayan Supabase, tidak pernah dalam laman web.

1. **SQL Editor**: jalankan `supabase/migrations_002_refleksi_ai.sql`.
2. **Edge Functions > Deploy a new function > Via Editor**: namakan `refleksi`, tampal isi `supabase/functions/refleksi/index.ts`, tekan **Deploy**. Biarkan *Verify JWT* hidup.
3. **Edge Functions > Secrets**: tambah `OPENAI_API_KEY` dengan kunci dari platform.openai.com. Pilihan: `OPENAI_MODEL` (lalai `gpt-4o-mini`).
4. Tetapkan had perbelanjaan bulanan di platform.openai.com > Settings > Limits.

## Kategori buku

Setiap buku boleh diletak dalam satu kategori: Kisah Hidup, Motivasi, Bisnes, Pelaburan, Teknologi, Umum atau Lain-lain. Untuk projek Supabase yang sudah wujud, jalankan `supabase/migrations_003_kategori.sql` sekali dalam **SQL Editor**. Buku lama akan masuk kategori Umum.

## Nota keselamatan

- Kunci **anon** memang direka untuk berada di pelayar. Data dilindungi oleh Row Level Security dalam `schema.sql`, jadi seorang pengguna tidak boleh membaca buku pengguna lain.
- Jangan sekali-kali letak kunci **service_role** dalam `config.js`.
- Pelan percuma Supabase menghantar e-mel pengesahan dengan had kecil setiap jam. Untuk ramai pengguna, sediakan SMTP sendiri di **Authentication > Emails > SMTP Settings**.

## Uji secara tempatan

```bash
python3 -m http.server 8000
# buka http://localhost:8000
```
