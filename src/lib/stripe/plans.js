export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    currency: "PHP",
    priceLabel: "₱0",
    auditsPerMonth: 3,
    maxWebsites: 1,
    devices: ["mobile"],
    maxCrawlPages: 1,
    aiRecommendations: false,
    pdfDownloads: false,
    historicalComparisons: false,
    features: [
      "3 audits per month",
      "Basic SEO report",
      "Mobile performance audit",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 499,
    currency: "PHP",
    priceLabel: "₱499",
    auditsPerMonth: 30,
    maxWebsites: 5,
    devices: ["mobile", "desktop"],
    maxCrawlPages: 10,
    aiRecommendations: true,
    pdfDownloads: true,
    historicalComparisons: false,
    stripePriceEnv: "STRIPE_PRICE_PRO",
    features: [
      "30 audits per month",
      "Full technical SEO report",
      "Site-wide crawl: duplicate content & redirect chains (up to 10 pages)",
      "AI recommendations",
      "Mobile and desktop audits",
      "PDF downloads",
    ],
  },
  business: {
    id: "business",
    name: "Business",
    price: 1499,
    currency: "PHP",
    priceLabel: "₱1,499",
    auditsPerMonth: 150,
    maxWebsites: Infinity,
    devices: ["mobile", "desktop"],
    maxCrawlPages: 25,
    aiRecommendations: true,
    pdfDownloads: true,
    historicalComparisons: true,
    stripePriceEnv: "STRIPE_PRICE_BUSINESS",
    features: [
      "150 audits per month",
      "Multiple websites",
      "Site-wide crawl: duplicate content & redirect chains (up to 25 pages)",
      "Advanced AI recommendations",
      "Historical comparisons",
      "Detailed reports",
    ],
  },
};

export function getPlan(planId) {
  return PLANS[planId] || PLANS.free;
}

export function planPriceId(planId) {
  const plan = PLANS[planId];
  if (!plan?.stripePriceEnv) return null;
  return process.env[plan.stripePriceEnv] || null;
}

export function planIdFromPriceId(priceId) {
  for (const plan of Object.values(PLANS)) {
    if (plan.stripePriceEnv && process.env[plan.stripePriceEnv] === priceId) {
      return plan.id;
    }
  }
  return null;
}
