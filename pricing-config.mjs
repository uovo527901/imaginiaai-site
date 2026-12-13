import { copyCatalog } from "./site-language.mjs";

export const billingPeriods = {
  yearly: "Yearly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  single: "1-month",
};

export const pricingFeatures = {
  unlimited: "Unlimited generations",
  watermark: "Remove watermark",
  duration: "Extend video length",
  resolution: "Higher resolution",
  lipSync: "Lip sync",
  queue: "Fast queue",
};

export const pricingTiers = { basic: "Basic", standard: "Standard", advanced: "Advanced", ultra: "Ultra" };
export const pricingMetrics = {
  monthlyPrice: "Monthly price",
  firstMonthPrice: "First month",
  credits: "Credits",
  images: "Images",
  videos: "Videos",
};

const examples = {
  basic: { rates: [7100, 9700, 8700, 11200], first: [5900, 6900, 6400, 9200], usage: [650, 130, 13], features: [] },
  standard: { rates: [15700, 20900, 18900, 23500], first: [12900, 15900, 14500, 19900], usage: [1650, 330, 33], features: ["watermark", "resolution"] },
  advanced: { rates: [29600, 38900, 34700, 43500], first: [23500, 29900, 26900, 36900], usage: [3500, 700, 70], features: ["watermark", "duration", "resolution", "lipSync", "queue"] },
  ultra: { rates: [54800, 71900, 64900, 79800], first: [43500, 54900, 49900, 67500], usage: [8000, 1600, 160], features: Object.keys(pricingFeatures) },
};

const fromKeys = (keys, value) => Object.fromEntries(Object.keys(keys).map((key, index) => [key, value(key, index)]));

export const defaultPricing = {
  currency: "KRW",
  example: true,
  heading: "",
  description: "",
  featureLabels: fromKeys(pricingFeatures, () => ""),
  plans: fromKeys(pricingTiers, (tier) => {
    const { rates, first, usage, features } = examples[tier];
    const [credits, images, videos] = usage;
    return {
      description: "",
      features: fromKeys(pricingFeatures, (feature) => features.includes(feature)),
      periods: fromKeys(billingPeriods, (_, index) => ({ monthlyPrice: rates[index], firstMonthPrice: first[index], credits, images, videos })),
    };
  }),
};

export function validatePricing(value) {
  const text = (input, max) => {
    if (typeof input !== "string" || input.length > max) throw new TypeError("Invalid text");
    return input.trim();
  };
  const flag = (input) => {
    if (typeof input !== "boolean") throw new TypeError("Invalid flag");
    return input;
  };
  if (!["KRW", "USD"].includes(value.currency)) throw new TypeError("Invalid currency");
  return {
    currency: value.currency,
    example: flag(value.example),
    heading: text(value.heading, 80),
    description: text(value.description, 240),
    featureLabels: fromKeys(pricingFeatures, (feature) => text(value.featureLabels[feature], 80)),
    plans: fromKeys(pricingTiers, (tier) => {
      const plan = value.plans[tier];
      return {
        description: text(plan.description, 120),
        features: fromKeys(pricingFeatures, (feature) => flag(plan.features[feature])),
        periods: fromKeys(billingPeriods, (period) => fromKeys(pricingMetrics, (metric) => {
          const amount = plan.periods[period][metric];
          const isPrice = metric.endsWith("Price");
          if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 100_000_000 ||
            (isPrice ? Number(amount.toFixed(2)) !== amount : !Number.isInteger(amount)))) throw new TypeError("Invalid amount");
          return amount;
        })),
      };
    }),
  };
}

export const pricingText = copyCatalog(`
Pricing|가격|料金|价格|Tarifs
Compare plans|요금제 비교|プランを比較|方案比较|Comparer les offres
Compare monthly credits and features across all four plans.|네 가지 요금제의 월간 크레딧과 기능을 비교해 보세요.|4つのプランの月間クレジットと機能を比較できます。|比较四种方案的每月积分和功能。|Comparez les crédits mensuels et les fonctionnalités des quatre offres.
Billing period|결제 주기|請求周期|计费周期|Période de facturation
Monthly price|월 가격|月額料金|月价|Prix mensuel
per month|월|月|月|mois
First month|첫 달 가격|初月料金|首月价格|Premier mois
Credits|크레딧 수|クレジット|积分|Crédits
Images|이미지 수|画像数|图片数|Images
Videos|영상 수|動画数|视频数|Vidéos
Per credit|1크레딧당 가격|1クレジットあたり|每积分价格|Par crédit
Unlimited generations|무제한 생성|無制限の生成|无限生成|Générations illimitées
Remove watermark|워터마크 제거|透かしの削除|去除水印|Suppression du filigrane
Extend video length|영상 길이 늘리기|動画の長さを延長|延长视频时长|Allongement des vidéos
Higher resolution|화질 높이기|高画質化|提高画质|Résolution supérieure
Lip sync|립싱크|リップシンク|口型同步|Synchronisation labiale
Fast queue|빠른 큐|優先キュー|快速队列|File prioritaire
Included|포함|含まれる|包含|Inclus
Not included|미포함|対象外|不包含|Non inclus
Example pricing|예시 가격|参考価格|示例价格|Tarifs d’exemple
Payments are not yet available.|아직 결제할 수 없습니다.|お支払いはまだご利用いただけません。|暂未开放支付。|Le paiement n’est pas encore disponible.
Live pricing is unavailable. Showing examples.|가격을 불러오지 못해 예시를 표시합니다.|最新の料金を取得できないため、例を表示しています。|无法加载当前价格，正在显示示例。|Tarifs indisponibles. Les exemples sont affichés.
Loading pricing…|가격을 불러오는 중…|料金を読み込み中…|正在加载价格…|Chargement des tarifs…
Edit pricing|가격표 편집|料金表を編集|编辑价目表|Modifier les tarifs
`, "en");
