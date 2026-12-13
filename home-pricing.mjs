import { billingPeriods, defaultPricing, pricingFeatures, pricingMetrics, pricingText, pricingTiers } from "./pricing-config.mjs";

export function scrollToPricing(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const section = document.getElementById("pricing");
  if (!section) return;
  event.preventDefault();
  if (location.hash !== "#pricing") history.pushState(null, "", "#pricing");
  requestAnimationFrame(() => {
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}

export function createHomePricing({ useEffect, useRef, useState }, jsx, jsxs) {
  return function HomePricing({ language, adminUrl, lowerCards }) {
    const [period, setPeriod] = useState("monthly");
    const [pricing, setPricing] = useState(defaultPricing);
    const [status, setStatus] = useState("loading");
    const section = useRef(null);
    useEffect(() => {
      const controller = new AbortController();
      fetch("/.netlify/functions/home-pricing", { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error("Pricing unavailable");
          return response.json();
        })
        .then((data) => { setPricing(data); setStatus("ready"); })
        .catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
      const frame = location.hash === "#pricing" ? requestAnimationFrame(() => section.current?.scrollIntoView()) : null;
      return () => {
        controller.abort();
        if (frame !== null) cancelAnimationFrame(frame);
      };
    }, []);

    const text = (source) => pricingText(language, source);
    const number = new Intl.NumberFormat(language);
    const currency = new Intl.NumberFormat(language, { style: "currency", currency: pricing.currency, maximumFractionDigits: 2 });
    const unitCurrency = new Intl.NumberFormat(language, { style: "currency", currency: pricing.currency, maximumFractionDigits: 4 });
    const format = (amount, formatter) => amount === null ? "—" : formatter.format(amount);
    const notice = status === "loading" ? "Loading pricing…" : status === "unavailable" ? "Live pricing is unavailable. Showing examples." : "";
    const plans = Object.entries(pricingTiers).filter(([tier]) => !lowerCards.hidden(`plan:${tier}`));

    return jsx("section", { id: "pricing", ref: section, tabIndex: -1, className: "home-pricing", "aria-labelledby": "pricing-heading", children:
      jsxs("div", { className: "home-pricing-inner", children: [
        jsxs("header", { className: "home-pricing-header", children: [
          jsxs("div", { children: [
            jsxs("div", { className: "home-pricing-overline", children: [
              jsx("p", { className: "home-pricing-kicker", children: text("Pricing") }),
              pricing.example && jsx("span", { className: "home-pricing-example", children: text("Example pricing") }),
            ] }),
            jsx("h2", { id: "pricing-heading", children: pricing.heading || text("Compare plans") }),
            jsx("p", { className: "home-pricing-intro", children: pricing.description || text("Compare monthly credits and features across all four plans.") }),
          ] }),
          jsx("div", { className: "home-pricing-periods", role: "group", "aria-label": text("Billing period"), children:
            Object.entries(billingPeriods).map(([key, label]) => jsx("button", {
              type: "button", lang: "en", "aria-pressed": period === key, onClick: () => setPeriod(key), children: label,
            }, key)),
          }),
        ] }),
        plans.length > 0 && jsx("div", { className: "home-pricing-grid", "aria-busy": status === "loading", children:
          plans.map(([tier, name]) => {
            const plan = pricing.plans[tier];
            const offer = plan.periods[period];
            const perCredit = offer.monthlyPrice !== null && offer.credits > 0 ? offer.monthlyPrice / offer.credits : null;
            const metrics = [
              [pricingMetrics.firstMonthPrice, format(offer.firstMonthPrice, currency)],
              [pricingMetrics.credits, format(offer.credits, number)],
              [pricingMetrics.images, format(offer.images, number)],
              [pricingMetrics.videos, format(offer.videos, number)],
              ["Per credit", format(perCredit, unitCurrency)],
            ];
            return lowerCards.present(`plan:${tier}`, { title: name, description: plan.description }, ({ title, description, image, editor }) => jsxs("article", {
              className: "home-pricing-card", "data-tier": tier, "aria-labelledby": `pricing-${tier}`, children: [
              jsxs("div", { className: "home-pricing-plan", children: [
                image,
                jsx("h3", { id: `pricing-${tier}`, lang: title === name ? "en" : undefined, children: title }),
                description && jsx("p", { children: description }),
              ] }),
              jsxs("div", { className: "home-pricing-rate", children: [
                jsx("strong", { children: format(offer.monthlyPrice, currency) }),
                jsx("span", { children: ` / ${text("per month")}` }),
              ] }),
              jsx("dl", { className: "home-pricing-metrics", children: metrics.map(([label, value]) =>
                jsxs("div", { children: [jsx("dt", { children: text(label) }), jsx("dd", { children: value })] }, label),
              ) }),
              jsx("button", { type: "button", className: "home-pricing-pay", disabled: true, "aria-describedby": "pricing-payment-note", lang: "en", children: tier === "basic" ? "Pay" : "Upgrade" }),
              jsx("ul", { className: "home-pricing-features", children: Object.entries(pricingFeatures).map(([feature, label]) => {
                const included = plan.features[feature];
                return jsxs("li", { "data-included": included, children: [
                  jsx("span", { className: "home-pricing-check", "aria-hidden": true, children: included ? "✓" : "−" }),
                  jsx("span", { children: pricing.featureLabels[feature] || text(label) }),
                  jsx("span", { className: "sr-only", children: `: ${text(included ? "Included" : "Not included")}` }),
                ] }, feature);
              }) }),
              editor,
            ] }, tier));
          }),
        }),
        jsxs("footer", { className: "home-pricing-footer", children: [
          jsx("p", { id: "pricing-payment-note", children: text("Payments are not yet available.") }),
          notice && jsx("p", { role: "status", children: text(notice) }),
          adminUrl && jsx("a", { href: adminUrl, children: text("Edit pricing") }),
        ] }),
      ] }),
    });
  };
}
