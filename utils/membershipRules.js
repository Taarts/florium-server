// Membership booking rules (decided 2026-12-16):
//   • 2x/week: at most 2 classes per Sunday–Saturday week, counted by the class date.
//     Unused classes expire with the week — there is no monthly count.
//   • Every membership: no class dated after the paid-through date (currentPeriodEnd,
//     or expiresAt for memberships added in the admin). The renewal day itself is included.
//   • Monthly (unlimited): one class per day.
// Used by POST /bookings, admin-add, both reschedule routes and waitlist Confirm.
const Booking = require("../models/Booking");
const { TZ } = require("./classTime");

const MEMBERSHIP_TYPES = ["member2x", "memberUnl"];
const WEEKLY_LIMIT     = { member2x: 2 };

// "YYYY-MM-DD" → { start: Sunday, end: Saturday } as "YYYY-MM-DD"
function weekRange(date) {
  const d = new Date(`${date}T00:00:00Z`);
  if (isNaN(d)) return null;
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  const start = d.toISOString().slice(0, 10);
  d.setUTCDate(d.getUTCDate() + 6);
  return { start, end: d.toISOString().slice(0, 10) };
}

// Paid-through date in studio time, as "YYYY-MM-DD"; null = no end date
function paidThroughDate(pass) {
  const end = pass.currentPeriodEnd || pass.expiresAt;
  if (!end) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(end));
}

const longDate = (ymd) =>
  new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });

// excludeBookingId: the booking being rescheduled (it shouldn't count against itself)
async function checkMembershipBooking(pass, date, { excludeBookingId = null } = {}) {
  if (!pass || !MEMBERSHIP_TYPES.includes(pass.type)) return { ok: true };

  const notThis = excludeBookingId ? { _id: { $ne: excludeBookingId } } : {};

  const paidThrough = paidThroughDate(pass);
  if (paidThrough && date > paidThrough)
    return { ok: false, error: `Your membership is paid through ${longDate(paidThrough)}. Classes after that can be booked once it renews.` };

  const limit = WEEKLY_LIMIT[pass.type];
  if (limit) {
    const wk = weekRange(date);
    if (!wk) return { ok: false, error: "Invalid class date." };
    const booked = await Booking.countDocuments({
      studentEmail: pass.studentEmail,
      paymentType:  pass.type,
      date:         { $gte: wk.start, $lte: wk.end },
      status:       { $ne: "cancelled" },
      ...notThis,
    });
    if (booked >= limit)
      return { ok: false, error: `Your 2x/week membership covers ${limit} classes per week (Sunday–Saturday). You already have ${booked} booked the week of ${longDate(wk.start)}.` };
  }

  if (pass.type === "memberUnl") {
    const sameDay = await Booking.exists({ studentEmail: pass.studentEmail, date, status: { $ne: "cancelled" }, ...notThis });
    if (sameDay)
      return { ok: false, error: "Your Monthly membership allows one class per day. You already have a booking for this date." };
  }

  return { ok: true };
}

module.exports = { checkMembershipBooking, weekRange, paidThroughDate, MEMBERSHIP_TYPES };
