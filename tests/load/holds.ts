/**
 * Many buyers against a running site: npm run test:load -- http://localhost:3000 <dateId> [buyers]
 * Never point it at the live site during a sale. Each buyer fights for the same 60 seats.
 */
const [base = "http://localhost:3000", dateId, count = "300"] = process.argv.slice(2);
if (!dateId) throw new Error("Usage: npm run test:load -- <address> <dateId> [buyers]");

const origin = new URL(base).origin;
const map = (await (await fetch(`${base}/api/dates/${dateId}/map/en`)).json()) as { seats: [number][] };
const taken = (await (await fetch(`${base}/api/dates/${dateId}/taken`)).json()) as { sold: number[]; held: number[] };
const busy = new Set([...taken.sold, ...taken.held]);
const pool = map.seats
  .map(([id]) => id)
  .filter((id) => !busy.has(id))
  .slice(0, 60);
if (pool.length < 10) throw new Error("Too few free seats on that date to test with.");

const times: number[] = [];
const statuses = new Map<number, number>();
const won: number[] = [];
const cookies: string[] = [];
await Promise.all(
  Array.from({ length: Number(count) }, async (_, i) => {
    const start = Math.floor(Math.random() * (pool.length - 3));
    const seats = pool.slice(start, start + 1 + (i % 3));
    const began = performance.now();
    const response = await fetch(`${base}/api/dates/${dateId}/hold`, {
      method: "POST",
      // A different made-up address per buyer, so the per-person limit does not hide the race.
      headers: { "Content-Type": "application/json", origin, "x-real-ip": `10.0.${i >> 8}.${i & 255}` },
      body: JSON.stringify({ seats }),
    });
    times.push(performance.now() - began);
    statuses.set(response.status, (statuses.get(response.status) ?? 0) + 1);
    const body = (await response.json()) as { seats?: number[] };
    if (response.ok) {
      won.push(...(body.seats ?? []));
      cookies.push((response.headers.get("set-cookie") ?? "").split(";")[0] ?? "");
    }
  }),
);
times.sort((a, b) => a - b);
const at = (p: number) => `${Math.round(times[Math.floor((times.length - 1) * p)] ?? 0)} ms`;
console.log(`Answers by status: ${[...statuses].map(([s, n]) => `${s} × ${n}`).join(", ")}`);
console.log(`Half answered within ${at(0.5)}, 95% within ${at(0.95)}, slowest ${at(1)}`);
console.log(`Seats given out: ${won.length}. Given twice: ${won.length - new Set(won).size}`);
await Promise.all(cookies.map((cookie) => fetch(`${base}/api/dates/${dateId}/hold`, { method: "DELETE", headers: { origin, cookie } })));
if (won.length !== new Set(won).size) process.exit(1);
export {};
