// Vercel serverless function. API key sirf yahan (server par) rehti hai.
module.exports = async (req, res) => {
  const { train = "", date = "" } = req.query;
  const fail = (code, msg) => res.status(code).json({ error: msg });

  if (!/^[0-9]{5}$/.test(train)) return fail(400, "5 digit ka train number daalo");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, "Date galat hai");
  const key = process.env.RAILCORE_KEY;
  if (!key) return fail(500, "Vercel mein RAILCORE_KEY set nahi hai");

  const url = `https://ir.railcore.tech/v1/trains/${train}/live` + (date ? `?date=${date}` : "");
  try {
    const r = await fetch(url, { headers: { "X-RailCore-Key": key }, signal: AbortSignal.timeout(9000) });
    const body = await r.json();
    if (!r.ok || !body.success) {
      const msg = {
        401: "API key galat hai",
        402: "Is mahine ki free limit khatam ho gayi",
        404: "Is date par ye train nahi chalti",
        429: "Limit cross ho gayi, thodi der baad try karo",
      }[r.status] || "Train data abhi nahi mil raha, dobara try karo";
      return fail(r.status, msg);
    }
    res.setHeader("Cache-Control", "s-maxage=30");
    res.status(200).json(body.data);
  } catch (e) {
    fail(502, "Server se connect nahi ho paya");
  }
};
