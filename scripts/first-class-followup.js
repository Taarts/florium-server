// First-class follow-up, run by hand (repo root). The 10am cron does this daily.
//   node scripts/first-class-followup.js --dry-run                 → who would get it today
//   node scripts/first-class-followup.js --dry-run --date 2026-11-18 → as if their first class was that date
//   node scripts/first-class-followup.js --date 2026-11-18         → send for that date
//   node scripts/first-class-followup.js --test you@example.com    → sample of both studio versions to you only
require("dotenv").config();
const mongoose = require("mongoose");
const { sendFirstClassFollowUps } = require("../services/firstClassFollowUp");

(async () => {
  const args   = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const i      = args.indexOf("--date");
  const date   = i >= 0 ? args[i + 1] : undefined;
  if (date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date || "")) { console.error("--date must be YYYY-MM-DD"); process.exit(1); }
  if (process.env.DEMO_MODE === "1" && !dryRun) { console.error("DEMO_MODE: dry run only"); process.exit(1); }

  // Test: sample email for each studio to one address. No database, no student is touched.
  const t = args.indexOf("--test");
  if (t >= 0) {
    const to = args[t + 1];
    if (!/^[^@\s]+@[^@\s]+$/.test(to || "")) { console.error("--test needs an email address"); process.exit(1); }
    const { sendFirstClassFollowUpEmail } = require("../email");
    const sample = { email: to, name: "Test Student", date: new Date().toISOString().slice(0, 10) };
    await sendFirstClassFollowUpEmail({ ...sample, studio: "iy-sp",    classTitle: "Iyengar Level 1", teacher: null });
    await sendFirstClassFollowUpEmail({ ...sample, studio: "flourish", classTitle: "Vinyasa Flow",    teacher: "Dominique" });
    await sendFirstClassFollowUpEmail({ ...sample, studio: "iy-sp",    classTitle: "Iyengar Level 1", teacher: null, hostName: "Ena Groff" });
    console.log(`Sent IY-SP, Flourish and guest samples to ${to}.`);
    return;
  }

  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) { console.error("No MONGO_URI / MONGODB_URI in .env"); process.exit(1); }
  await mongoose.connect(uri);
  const list = await sendFirstClassFollowUps({ date, dryRun });
  console.log(`${list.length} student(s)${dryRun ? " would get it" : " processed"}${date ? ` for ${date}` : ""}.`);
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
