// Supabase Edge Function: refleksi
// Membaca catatan satu buku milik pengguna yang log masuk, meminta OpenAI
// menulis refleksi ringkas dalam Bahasa Melayu, dan menyimpannya pada buku itu.
//
// Rahsia yang diperlukan (Edge Functions > Secrets):
//   OPENAI_API_KEY  kunci API OpenAI anda (wajib)
//   OPENAI_MODEL    model pilihan (pilihan, lalai: gpt-4o-mini)
// SUPABASE_URL dan SUPABASE_ANON_KEY disediakan secara automatik oleh Supabase.

import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

// Had mudah: satu refleksi bagi setiap buku setiap 30 saat.
const COOLDOWN_MS = 30_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Kaedah tidak dibenarkan." }, 405);

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return json({ error: "Kunci OpenAI belum ditetapkan pada pelayan." }, 500);

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ error: "Sila log masuk semula." }, 401);

  // Klien bertindak sebagai pengguna itu, jadi RLS memastikan hanya buku sendiri boleh dibaca.
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userData, error: userErr } = await sb.auth.getUser();
  if (userErr || !userData.user) return json({ error: "Sila log masuk semula." }, 401);

  let bookId = "";
  try { bookId = String((await req.json()).bookId ?? ""); } catch { /* ignore */ }
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) return json({ error: "Buku tidak sah." }, 400);

  const { data: book, error: bookErr } = await sb.from("books").select("*").eq("id", bookId).single();
  if (bookErr || !book) return json({ error: "Buku tidak dijumpai." }, 404);

  const notes = String(book.notes ?? "").trim();
  if (!notes) return json({ error: "Tulis catatan dahulu sebelum meminta refleksi." }, 400);
  if (book.ai_reflected_at && Date.now() - Date.parse(book.ai_reflected_at) < COOLDOWN_MS) {
    return json({ error: "Tunggu sebentar sebelum meminta refleksi semula." }, 429);
  }

  const status = { akan: "akan dibaca", sedang: "sedang dibaca", telah: "telah dibaca" }[book.status as string] ?? "";
  const progress = book.total_pages > 0 ? `muka surat ${book.last_page} daripada ${book.total_pages}` : "";

  const system =
    "Anda pembimbing membaca yang mesra. Tulis dalam Bahasa Melayu yang mudah dan semula jadi. " +
    "Berdasarkan catatan pembaca sahaja, tulis refleksi ringkas (paling banyak 180 patah perkataan) dengan susunan ini:\n" +
    "Ringkasan: 1-2 ayat tentang apa yang pembaca tangkap.\n" +
    "Tema dan pengajaran: 2-3 titik pendek.\n" +
    "Soalan renungan: 2 soalan untuk pembaca fikirkan.\n" +
    "Jangan reka fakta tentang buku yang tiada dalam catatan. Jangan guna Markdown tebal atau tajuk #.";
  const user =
    `Buku: ${book.title}${book.author ? ` oleh ${book.author}` : ""} (${book.type === "ebook" ? "ebook" : "buku"}, ${status}${progress ? `, ${progress}` : ""}).\n\n` +
    `Catatan pembaca:\n"""\n${notes.slice(0, 8000)}\n"""`;

  const ai = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      max_tokens: 600,
      temperature: 0.7,
    }),
  });
  if (!ai.ok) {
    console.error("OpenAI error", ai.status, await ai.text());
    const msg = ai.status === 429
      ? "Had penggunaan OpenAI dicapai. Cuba lagi kemudian."
      : "Perkhidmatan AI tidak dapat dihubungi. Cuba lagi sebentar.";
    return json({ error: msg }, 502);
  }
  const out = await ai.json();
  const reflection = String(out?.choices?.[0]?.message?.content ?? "").trim();
  if (!reflection) return json({ error: "AI tidak memberi jawapan. Cuba lagi." }, 502);

  const { data: saved, error: saveErr } = await sb
    .from("books")
    .update({ ai_reflection: reflection, ai_reflected_at: new Date().toISOString() })
    .eq("id", bookId)
    .select()
    .single();
  if (saveErr) return json({ error: "Refleksi tidak dapat disimpan." }, 500);

  return json({ book: saved });
});
