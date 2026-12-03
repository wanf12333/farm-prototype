// Local preview of the three annual plans, using the approved area and price table.
const tiers = [[10, "入门", 700], [20, "标准", 1300], [30, "主推", 1800]];
export const adoptionSkus = tiers.map(([area, label, yuan]) => ({
  skuId: "sample-" + area, type: "adoption", name: area + "㎡ " + label + " · 土地年租",
  priceFen: String(yuan * 100), priceYuanDisplay: String(yuan),
  specification: { areaM2: area, periodMonths: 12, layoutBedCount: area / 5 },
  cropOptions: [], quantity: null, layoutTemplateId: null
}));
