// Shared membership config — used by routes/passes.js (subscribe route)
// and routes/stripeWebhook.js (invoice.payment_succeeded handler).
//
// classesTotal=null = no class count on the pass. member2x is limited by
// utils/membershipRules.js instead (2 per Sun–Sat week, nothing past the paid-through date).
// priceEnv names the env var that holds the Stripe Price ID for that tier.
module.exports = {
  member2x:  { classesTotal: null, priceEnv: "STRIPE_PRICE_MEMBER_2X"  }, // 2 per Sun–Sat week (membershipRules)
  memberUnl: { classesTotal: null, priceEnv: "STRIPE_PRICE_MEMBER_UNL" }, // unlimited
  videoSub:  { classesTotal: null, priceEnv: "STRIPE_PRICE_VIDEO_SUB" }, // $99/mo unlimited video
};
