const express = require("express");
const router  = express.Router();

const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

// POST /api/payments/intent  — updated to accept amount
router.post("/intent", async (req, res) => {
  const { email } = req.body;
  const amount = Math.round(Number(req.body.amount)); // whole cents: 18.85 * 100 is 1884.999… in JS
  if (!Number.isFinite(amount) || amount < 50) return res.status(400).json({ error: "Invalid amount" });

  try {
    const customers = await stripe.customers.list({ email, limit: 1 });
    const customer = customers.data[0] ?? await stripe.customers.create({ email });

    const intent = await stripe.paymentIntents.create({
      amount,                                       // variable now
      currency: "usd",
      customer: customer.id,
    });

    res.json({ clientSecret: intent.client_secret });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Stripe error" });
  }
});
module.exports = router;