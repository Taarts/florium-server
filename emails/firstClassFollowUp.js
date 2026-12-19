"use strict";
// First-class follow-up: a personal welcome a couple of days after a student's first class,
// asking for feedback, with the studio's social links under the signature.
// Branded per studio (see services/firstClassFollowUp.js for how the studio is chosen).
// Deliberately looks like a note from Tricia: no banner, no buttons.

const ADDRESS = process.env.STUDIO_ADDRESS || "6798 Crosswinds Dr N, D-106, St. Petersburg, FL 33710";
const SIGNER  = process.env.FOLLOWUP_SIGNER || "Tricia Amheiser";

const STUDIOS = {
  "iy-sp": {
    name:      "Iyengar Yoga St. Petersburg",
    site:      "https://iy-sp.com",
    siteLabel: "iy-sp.com",
    color:     "#842953",
    buttons: [
      ["Buy a pass",       "https://iy-sp.com/pricing#passes"],
      ["Buy a membership", "https://iy-sp.com/pricing#memberships"],
      ["Book a class",     "https://iy-sp.com/"],
    ],
    fromEmail: process.env.IYSP_FOLLOWUP_FROM || process.env.FROM_EMAIL || "info@iy-sp.com",
    replyTo:   process.env.IYSP_FOLLOWUP_REPLY_TO || "info@iy-sp.com",
    checkIn:   "A first Iyengar class can be a lot to take in, with the props, the detail and the new names for poses, so I wanted to check in.",
    closing:   "I'd love to see you back on the mat soon.",
    socials: [
      ["Instagram", "https://www.instagram.com/iyengar_stpete/"],
      ["Facebook",  process.env.IYSP_FACEBOOK_URL || "https://www.facebook.com/1440648088044519"],
      ["Bluesky",   "https://bsky.app/profile/iyengaryogastpete.bsky.social"],
    ],
  },
  "flourish": {
    name:      "Flourish Yoga & Wellness",
    site:      "https://flourishyoga.studio",
    siteLabel: "flourishyoga.studio",
    color:     "#E06B52",
    buttons: [
      ["Buy a pass",       "https://flourishyoga.studio/passes#passes"],
      ["Buy a membership", "https://flourishyoga.studio/passes#memberships"],
      ["Book a class",     "https://flourishyoga.studio/book"],
    ],
    // Stays on the verified iy-sp.com sender until flourishyoga.studio is a Brevo sender
    fromEmail: process.env.FLOURISH_FOLLOWUP_FROM || process.env.FROM_EMAIL || "info@iy-sp.com",
    replyTo:   process.env.FLOURISH_FOLLOWUP_REPLY_TO || "info@flourishyoga.studio",
    checkIn:   "A first class at a new studio can be a lot to take in, so I wanted to check in.",
    closing:   "We'd love to see you back on the mat soon.",
    socials: [
      ["Instagram", "https://www.instagram.com/flourishyoga_studio/"],
      ["Facebook",  process.env.FLOURISH_FACEBOOK_URL || "https://www.facebook.com/122106586743536585"],
      ["Bluesky",   "https://bsky.app/profile/flourishyoga.bsky.social"],
    ],
  },
};

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// "2026-11-18" → "Wednesday, November 18" (noon UTC so the day never shifts)
function dayLabel(date) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}

function studioFor(studio) {
  return STUDIOS[studio] || STUDIOS["iy-sp"];
}

// { studio, name, classTitle, teacher (null = don't name), date, hostName (guest of; null = not a guest) }
//   → { subject, html, text, sender, replyTo }
function firstClassFollowUp({ studio, name, classTitle, teacher, date, hostName }) {
  const st    = studioFor(studio);
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const host  = String(hostName || "").trim().split(/\s+/)[0];
  const what  = `${classTitle}${teacher ? ` with ${teacher}` : ""} on ${dayLabel(date)}`;
  const socials = st.socials.filter(([, url]) => url);

  const paras = [
    `Hi ${first},`,
    `Thank you for coming to ${what}${host ? ` with ${host}` : ""}. It was lovely to have you ${studio === "iy-sp" ? "in class" : "in the room"}.`,
    `${st.checkIn} How did it feel? Was there anything you enjoyed, anything that didn't quite work for you, or anything you'd like more of? Just hit reply. Every message comes straight to me, and I read them all.`,
    host
      ? `You'd be very welcome back, with ${host} or on your own. You can book a single class or pick up a pass below, and if you're not sure which class to try next, tell me a little about what you're looking for and I'll point you in the right direction.`
      : `If you're not sure which class to try next, tell me a little about what you're looking for and I'll point you in the right direction.`,
    st.closing,
  ];

  const P = "margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.6;color:#333333;";
  const SMALL = "margin:0;font-family:Georgia,'Times New Roman',serif;font-size:13px;line-height:1.6;color:#666666;";
  const A = "color:#333333;text-decoration:underline;";
  const linkSite = (s) => esc(s).replace(esc(st.siteLabel), `<a href="${st.site}" style="${A}">${esc(st.siteLabel)}</a>`);

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<style>:root { color-scheme: light only; supported-color-schemes: light only; }</style></head>
<body style="margin:0;padding:24px 16px;background:#ffffff;color:#333333;">
<div style="max-width:560px;">
${paras.map((t) => `<p style="${P}">${linkSite(t)}</p>`).join("\n")}
<p style="${P}">Warmly,</p>
<p style="${P}">${esc(SIGNER)}<br>${esc(st.name)}<br>${esc(ADDRESS)}<br><a href="${st.site}" style="${A}">${esc(st.siteLabel)}</a></p>
<p style="margin:8px 0 20px;">${st.buttons.map(([label, url]) => `<a href="${esc(url)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;background:${st.color};color:#ffffff;border-radius:6px;font-family:Helvetica,Arial,sans-serif;font-size:14px;font-weight:bold;text-decoration:none;">${esc(label)}</a>`).join("")}</p>
${socials.length ? `<p style="${SMALL}border-top:1px solid #e5e5e5;padding-top:12px;">Join us online: ${socials.map(([label, url]) => `<a href="${esc(url)}" style="color:#666666;text-decoration:underline;">${label}</a>`).join(" &nbsp;·&nbsp; ")}</p>` : ""}
</div>
</body></html>`;

  const text = [
    ...paras,
    "Warmly,",
    [SIGNER, st.name, ADDRESS, st.siteLabel].join("\n"),
    st.buttons.map(([label, url]) => `${label}: ${url}`).join("\n"),
    ...(socials.length ? [`—\nJoin us online:\n${socials.map(([label, url]) => `${label}: ${url}`).join("\n")}`] : []),
  ].join("\n\n");

  return {
    subject: `So glad you joined us, ${first}`,
    html,
    text,
    sender:  { name: st.name, email: st.fromEmail },
    replyTo: { email: st.replyTo },
  };
}

module.exports = { firstClassFollowUp, FOLLOWUP_STUDIOS: STUDIOS };
