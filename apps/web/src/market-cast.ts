export type MarketCastArt = Readonly<{
  key: string;
  url: string;
  height: number;
  foot: number;
}>;

const helper = {
  key: "market-helper-v1",
  url: "/art/chibi/market-helper-v1.webp",
  height: 80,
  foot: 0.985,
} as const satisfies MarketCastArt;

export function getMarketCastArt(id: string): MarketCastArt | undefined {
  return id === "dyn:market-helper" ? helper : undefined;
}

export const marketCastAssets = [helper] as const;
