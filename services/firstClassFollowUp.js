"use strict";
// First-class follow-up: finds students whose first class was FIRST_CLASS_FOLLOWUP_DAYS ago
// (default 2, ET) and sends each one a personal welcome (emails/firstClassFollowUp.js).
//
// Studio (which links/branding): the site they booked from (Booking.source), else the class's studio.
// One per student, ever: Student.firstClassFollowUpSentAt.
// Skipped: privates, teacher bookings, workshops, unsubscribed students, and students on file
// for 60+ days before that class (here before online booking, so not really a first class).
const Booking  = require("../models/Booking");
const Class    = require("../models/Class");
const Student  = require("../models/Student");
const Override = require("../models/Override");
const { STUDIOS, STUDIO_ID } = require("../config/studio");

const DAYS               = Number(process.env.FIRST_CLASS_FOLLOWUP_DAYS || 2);
const SKIP_TYPES         = ["teacher", "private1", "private3", "private10"];
const PRIOR_STUDENT_DAYS = 60;
const DAY_MS             = 24 * 60 * 60 * 1000;

// Owner's own classes don't name the teacher (the email is signed by her)
const lowerList      = (v) => String(v).split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
const OWNER_TEACHERS = lowerList(process.env.DIGEST_OWNER_TEACHERS || "Tricia");
const isOwner = (t) => { const x = t.toLowerCase(); return OWNER_TEACHERS.some((o) => x === o || x.startsWith(o + " ")); };

// YYYY-MM-DD in America/New_York, offsetDays from today
function etDateStr(offsetDays = 0) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(Date.now() + offsetDays * DAY_MS));
}

// Substitute (one-date Override) wins over the class's teacher; web stores Class _id, accept id too
async function teacherFor(cls, date) {
  const ov = await Override.findOne(
    { classId: { $in: [cls.id, String(cls._id)] }, date, teacher: { $nin: [null, ""] } }
  ).lean();
  return String(ov?.teacher || cls.teacher || "").trim();
}

async function findFirstClassFollowUps(date = etDateStr(-DAYS)) {
  const bookings = await Booking.find({
    date,
    status:      "confirmed",
    paymentType: { $nin: SKIP_TYPES },
    classId:     { $not: /^(private__|ws_)/ },
  }).sort({ createdAt: 1 }).lean();

  const out  = [];
  const seen = new Set();
  for (const b of bookings) {
    const email = b.studentEmail;
    if (seen.has(email)) continue;
    seen.add(email);

    // First class = nothing confirmed on an earlier date
    if (await Booking.exists({ studentEmail: email, status: "confirmed", date: { $lt: date } })) continue;

    const student = await Student.findOne({ email }).lean();
    if (!student || student.firstClassFollowUpSentAt || student.emailUnsubscribed) continue;
    const since = student.firstVisit || student.createdAt;
    if (since && since < new Date(new Date(`${date}T12:00:00Z`).getTime() - PRIOR_STUDENT_DAYS * DAY_MS)) continue;

    const cls = await Class.findOne({ id: b.classId }).lean();
    if (!cls) continue;

    const studio  = STUDIOS.includes(b.source) ? b.source : (STUDIOS.includes(cls.studio) ? cls.studio : STUDIO_ID);
    const teacher = await teacherFor(cls, date);
    out.push({
      email,
      name:       student.name || b.studentName,
      studio,
      studioFrom: STUDIOS.includes(b.source) ? "booking site" : "class studio",
      classTitle: cls.title,
      teacher:    teacher && !isOwner(teacher) ? teacher : null,
      hostName:   b.guestOf ? (b.guestOfName || null) : null, // came as a student's guest
      date,
    });
  }
  return out;
}

async function sendFirstClassFollowUps({ date, dryRun = false } = {}) {
  const { sendFirstClassFollowUpEmail } = require("../email");
  const list = await findFirstClassFollowUps(date);
  for (const f of list) {
    const label = `${f.studio} (${f.studioFrom}) → ${f.email} · ${f.classTitle}${f.teacher ? " with " + f.teacher : ""} · ${f.date}${f.hostName ? ` · guest of ${f.hostName}` : ""}`;
    if (dryRun) { console.log(`[dry-run] ${label}`); continue; }

    // Claim before sending so an overlapping run can't send twice
    const claimed = await Student.updateOne(
      { email: f.email, firstClassFollowUpSentAt: null },
      { $set: { firstClassFollowUpSentAt: new Date() } }
    );
    if (!claimed.modifiedCount) continue;

    try {
      await sendFirstClassFollowUpEmail(f);
      console.log(`✓ First-class follow-up sent: ${label}`);
    } catch (err) {
      await Student.updateOne({ email: f.email }, { $set: { firstClassFollowUpSentAt: null } });
      console.error(`✗ First-class follow-up failed for ${f.email}:`, err.message);
    }
  }
  return list;
}

module.exports = { findFirstClassFollowUps, sendFirstClassFollowUps, etDateStr };
