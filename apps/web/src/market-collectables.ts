export const marketCollectables = Object.freeze({
  "fruit-sample": Object.freeze({
    item: "marketSampleVoucher",
    instanceId: "market-sample-voucher",
    label: "một phiếu thử trái cây",
  }),
  "packing-station": Object.freeze({
    item: "marketPackingVoucher",
    instanceId: "market-packing-voucher",
    label: "một phiếu đóng gói",
  }),
} as const);

export function marketCollectable(id: string) {
  if (Object.hasOwn(marketCollectables, id))
    return marketCollectables[id as keyof typeof marketCollectables];
}
