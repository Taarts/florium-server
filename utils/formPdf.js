// utils/formPdf.js — signed PDF record for branded site forms (/forms/:slug).
// Same in-memory pdfkit pattern as the waiver. `text` overrides a question's
// label with the full legal wording; a PNG data-URL answer renders as the signature.

const PDFDoc = require("pdfkit");

const SIG_RE = /^data:image\/png;base64,/;
const fmt = (d) => new Date(d).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "long", timeStyle: "short" });

function generateFormPdf({ title, subtitle, intro, text = {}, name, email, ip, submittedAt, answers }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDoc({ margin: 50, info: { Title: title, Author: "Iyengar Yoga St. Petersburg" } });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(18).font("Helvetica-Bold").text(title, { align: "center" });
    if (subtitle) doc.fontSize(11).font("Helvetica").text(subtitle, { align: "center" });
    doc.fontSize(11).font("Helvetica").text("Iyengar Yoga St. Petersburg", { align: "center" });
    doc.moveDown();

    if (intro) { doc.fontSize(10).font("Helvetica").text(intro, { align: "justify" }); doc.moveDown(); }

    doc.fontSize(10).font("Helvetica-Bold").text("Name: ", { continued: true }).font("Helvetica").text(name);
    doc.font("Helvetica-Bold").text("Email: ", { continued: true }).font("Helvetica").text(email || "—");
    doc.moveDown();

    const signature = answers.find(({ a }) => typeof a === "string" && SIG_RE.test(a));

    answers.filter((x) => x !== signature).forEach(({ id, q, a }) => {
      doc.fontSize(10).font("Helvetica-Bold").text(text[id] || q, { align: "justify" });
      doc.moveDown(0.25).font("Helvetica");
      if (Array.isArray(a)) {
        if (a.length) a.forEach((v) => doc.text(`•  ${v}`, { indent: 10 }));
        else doc.text("—");
      } else if (a && typeof a === "object") {
        const e = Object.entries(a);
        if (e.length) e.forEach(([k, v]) => doc.text(`${k}: ${v}`, { indent: 10 }));
        else doc.text("—");
      } else doc.text(String(a ?? "").trim() || "—");
      doc.moveDown(0.8);
    });

    if (signature) {
      if (doc.y > doc.page.height - 200) doc.addPage();
      doc.fontSize(11).font("Helvetica-Bold").text("Signature:");
      doc.moveDown(0.5);
      try {
        doc.image(Buffer.from(signature.a.replace(SIG_RE, ""), "base64"), { width: 250 });
      } catch {
        doc.fontSize(10).font("Helvetica").text("[Signature image could not be rendered]");
      }
      doc.moveDown(0.5);
      doc.fontSize(9).font("Helvetica").fillColor("#555")
        .text(`Signed electronically by ${name} on ${fmt(submittedAt)}${ip ? ` · IP ${ip}` : ""}`);
    }

    doc.end();
  });
}

module.exports = { generateFormPdf };
