// BirdLine · prodotti di La Voliera di Barbiani per la pubblicità nell'app
// Il sito del negozio non permette all'app di leggere i prodotti direttamente (CORS):
// questa funzione li legge dal negozio (WooCommerce Store API, dati pubblici) e li restituisce all'app.
// Pubblicazione:  supabase functions deploy voliera-prodotti --no-verify-jwt

const SHOP = "https://lavolieradibarbiani.it";
const PROD = SHOP + "/prodotto/";
const IMG = SHOP + "/sito/wp-content/uploads/";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

type Item = { n: string; u: string; p: number; r: number; i: string };
let cache: { at: number; items: Item[] } | null = null;   // resta in memoria finché la funzione è attiva
const TTL = 6 * 60 * 60 * 1000;

function decode(s: string) {
  return s.replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

async function load(): Promise<Item[]> {
  const out: Item[] = [];
  let pages = 1;
  for (let page = 1; page <= pages && page <= 20; page++) {
    const r = await fetch(`${SHOP}/wp-json/wc/store/v1/products?per_page=100&page=${page}`);
    if (!r.ok) break;
    pages = Number(r.headers.get("x-wp-totalpages") || 1);
    const list = await r.json();
    for (const x of list) {
      if (!x.is_in_stock || !String(x.permalink || "").startsWith(PROD)) continue;
      const im = x.images?.[0]?.thumbnail || x.images?.[0]?.src || "";
      out.push({
        n: decode(String(x.name)).replace(/\s*cod\.\s*\d+\s*$/i, "").trim(),
        u: x.permalink.slice(PROD.length).replace(/\/$/, ""),
        p: Number(x.prices?.price || 0),
        r: Number(x.prices?.regular_price || 0),
        i: im.startsWith(IMG) ? im.slice(IMG.length) : "",
      });
    }
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (!cache || Date.now() - cache.at > TTL) {
      const items = await load();
      if (items.length) cache = { at: Date.now(), items };
    }
    return new Response(JSON.stringify(cache ? cache.items : []), {
      headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=21600" },
    });
  } catch (e) {
    console.error("voliera-prodotti:", e);   // il dettaglio resta solo nei log di Supabase
    return new Response(JSON.stringify({ error: "Errore temporaneo" }), { status: 502, headers: { ...CORS, "Content-Type": "application/json" } });
  }
});
