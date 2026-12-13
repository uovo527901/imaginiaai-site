import { billingPeriods, pricingFeatures, pricingMetrics, pricingText, pricingTiers } from "./pricing-config.mjs";

const endpoint = "/.netlify/functions/home-pricing";

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, attributes);
  node.append(...children);
  return node;
}

export function initializePricingEditor(panel, language) {
  const text = (source) => pricingText(language, source);
  const label = (korean, english) => language === "ko" ? korean : english;
  const content = panel.querySelector(".pricing-editor-content");
  const status = panel.querySelector("[role='status']");
  panel.querySelector("summary").textContent = text("Edit pricing");
  let loading = false;

  function render(config) {
    const input = (title, name, attributes) => element("label", {}, title, element("input", { name, ...attributes }));
    const textInput = (title, name, value, maxLength, placeholder = "") => input(title, name, { value, maxLength, placeholder });
    const flag = (title, name, checked) => element("label", { className: "pricing-editor-flag" }, element("input", { name, type: "checkbox", checked }), title);
    const currency = element("select", { name: "currency" }, ...["KRW", "USD"].map((value) => element("option", { value, textContent: value })));
    currency.value = config.currency;
    const controls = element("fieldset", {},
      element("legend", {}, label("공통 설정", "General settings")),
      element("div", { className: "pricing-editor-fields" },
        element("label", {}, label("통화", "Currency"), currency),
        flag(text("Example pricing"), "example", config.example),
        textInput(label("가격표 제목", "Heading"), "heading", config.heading, 80, text("Compare plans")),
        textInput(label("가격표 설명", "Introduction"), "description", config.description, 240, text("Compare monthly credits and features across all four plans.")),
      ),
      element("details", {}, element("summary", {}, label("기능 이름 편집", "Edit feature labels")),
        element("div", { className: "pricing-editor-fields" }, ...Object.entries(pricingFeatures).map(([key, name]) =>
          textInput(text(name), `label.${key}`, config.featureLabels[key], 80, text(name)),
        )),
      ),
    );
    const plans = Object.entries(pricingTiers).map(([tier, name]) => {
      const plan = config.plans[tier];
      return element("details", { className: "pricing-editor-plan" }, element("summary", {}, name),
        textInput(label("요금제 설명", "Plan description"), `${tier}.description`, plan.description, 120),
        element("fieldset", {}, element("legend", {}, label("포함 기능", "Included features")),
          element("div", { className: "pricing-editor-fields" }, ...Object.entries(pricingFeatures).map(([key, feature]) =>
            flag(config.featureLabels[key] || text(feature), `${tier}.${key}`, plan.features[key]),
          )),
        ),
        element("div", { className: "pricing-editor-periods" }, ...Object.entries(billingPeriods).map(([period, title]) =>
          element("fieldset", {}, element("legend", {}, title), element("div", { className: "pricing-editor-fields" },
            ...Object.entries(pricingMetrics).map(([key, metric]) => input(text(metric), `${tier}.${period}.${key}`, {
              type: "number", value: plan.periods[period][key] ?? "", min: 0, max: 100_000_000,
              step: key.endsWith("Price") ? "0.01" : "1", placeholder: "—",
            })),
          )),
        )),
      );
    });
    const save = element("button", { type: "submit" }, label("가격표 저장", "Save pricing"));
    const fields = element("fieldset", { className: "pricing-editor-body" }, controls, ...plans, save);
    const form = element("form", {},
      element("p", {}, label("가격과 제공량은 주기별로 설정합니다. 비워 둔 숫자는 ‘—’로 표시되고, 1크레딧당 가격은 월 가격을 크레딧 수로 나누어 계산합니다.", "Set prices and allowances for each period. Blank numbers show as ‘—’. Price per credit is calculated from monthly price and credits.")),
      fields,
    );
    content.replaceChildren(form);

    form.addEventListener("input", () => { if (!fields.disabled) status.textContent = ""; });
    form.addEventListener("invalid", (event) => {
      const plan = event.target.closest(".pricing-editor-plan");
      if (plan) plan.open = true;
    }, true);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const draft = {
        currency: formData.get("currency"), example: formData.has("example"),
        heading: formData.get("heading"), description: formData.get("description"),
        featureLabels: Object.fromEntries(Object.keys(pricingFeatures).map((key) => [key, formData.get(`label.${key}`)])),
        plans: Object.fromEntries(Object.keys(pricingTiers).map((tier) => [tier, {
          description: formData.get(`${tier}.description`),
          features: Object.fromEntries(Object.keys(pricingFeatures).map((key) => [key, formData.has(`${tier}.${key}`)])),
          periods: Object.fromEntries(Object.keys(billingPeriods).map((period) => [period,
            Object.fromEntries(Object.keys(pricingMetrics).map((key) => {
              const value = formData.get(`${tier}.${period}.${key}`);
              return [key, value === "" ? null : Number(value)];
            })),
          ])),
        }])),
      };
      fields.disabled = true;
      status.textContent = label("저장 중…", "Saving…");
      try {
        const response = await fetch(endpoint, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (response.status === 401) {
          status.textContent = label("관리자 로그인이 만료되었습니다. 새 탭에서 다시 로그인한 뒤 저장하세요.", "Your admin session expired. Sign in again in a new tab, then retry saving here.");
        } else if (!response.ok) {
          status.textContent = label("저장하지 못했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.", "Could not save pricing. Check the values and try again.");
        } else {
          status.textContent = label("저장했습니다. 홈 화면을 새로고침하면 반영됩니다.", "Saved. Refresh the home page to see the changes.");
        }
      } catch {
        status.textContent = label("서버에 연결하지 못했습니다. 다시 시도해 주세요.", "Could not connect. Try again.");
      } finally {
        fields.disabled = false;
      }
    });
  }

  async function load() {
    if (loading || content.querySelector("form")) return;
    loading = true;
    content.replaceChildren();
    status.textContent = text("Loading pricing…");
    try {
      const response = await fetch(endpoint);
      if (!response.ok) throw new Error("Pricing unavailable");
      render(await response.json());
      status.textContent = "";
    } catch {
      status.textContent = label("가격표를 불러오지 못했습니다.", "Could not load pricing.");
      const retry = element("button", { type: "button" }, label("다시 시도", "Retry"));
      retry.addEventListener("click", load);
      content.append(retry);
    } finally {
      loading = false;
    }
  }

  panel.addEventListener("toggle", () => { if (panel.open) load(); });
  return () => {
    if (location.hash !== `#${panel.id}` || panel.open) return;
    panel.open = true;
    panel.scrollIntoView();
  };
}
