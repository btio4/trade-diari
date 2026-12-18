import { readFileSync } from "node:fs";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) {
  console.error("Falten SUPABASE_URL o SUPABASE_SERVICE_KEY");
  process.exit(1);
}

const txt = readFileSync("out.txt", "utf8");
const o = JSON.parse(txt.slice(txt.indexOf("{")));
const list = (o.data || o).closedPositions || [];

const rows = list.map((p) => ({
  id: String(p.id),
  symbol: p.symbol,
  side: p.side,
  volume: p.volume,
  open_time: new Date(p.openTime).toISOString(),
  close_time: new Date(p.closeTime).toISOString(),
  open_price: p.openPrice,
  profit: p.profit,
  swap: p.swaps,
  raw: p,
}));

if (rows.length === 0) {
  console.log("Cap operació per pujar");
  process.exit(0);
}

const res = await fetch(`${url}/rest/v1/trades?on_conflict=id`, {
  method: "POST",
    headers: {
    apikey: key,
    ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  },
  body: JSON.stringify(rows),
});

if (!res.ok) {
  console.error("Error Supabase:", res.status, await res.text());
  process.exit(1);
}
console.log(`Pujades ${rows.length} operacions`);
