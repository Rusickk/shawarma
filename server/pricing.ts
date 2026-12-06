export const SIZE_PRICES: Record<string, { label: string; delta: number }> = {
  std: { label: 'Стандарт', delta: 0 },
  big: { label: 'Большая', delta: 15 },
  xl: { label: 'XL', delta: 30 },
};

export const SAUCE_PRICES: Record<string, { label: string; price: number }> = {
  garlic: { label: 'Чесночный', price: 7 },
  bbq: { label: 'Барбекю', price: 7 },
  'honey-mustard': { label: 'Горчично-медовый', price: 8 },
  burger: { label: 'Бургерный', price: 8 },
};

export function computeOptions(params: {
  categoryName: string;
  slug: string | null;
  sizeId?: string;
  sauceIds?: string[];
}): { extraPrice: number; optionsText: string } {
  const isShawarma = params.categoryName === 'Шаверма';
  const isClassic = params.slug === 'classic';

  const parts: string[] = [];
  let extraPrice = 0;

  if (isShawarma) {
    const size = SIZE_PRICES[params.sizeId ?? 'std'] ?? SIZE_PRICES.std;
    parts.push(size.label);
    extraPrice += size.delta;
  }

  if (isClassic && Array.isArray(params.sauceIds) && params.sauceIds.length > 0) {
    const uniqueSauces = Array.from(new Set(params.sauceIds));
    const sauceLabels: string[] = [];
    for (const sid of uniqueSauces) {
      const sauce = SAUCE_PRICES[sid];
      if (sauce) {
        extraPrice += sauce.price;
        sauceLabels.push(sauce.label);
      }
    }
    if (sauceLabels.length > 0) {
      parts.push(sauceLabels.join(', '));
    }
  }

  return {
    extraPrice,
    optionsText: parts.join(' · '),
  };
}
