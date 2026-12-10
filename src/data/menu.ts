import type { SauceOption, SizeOption } from '../types';
import garlicSauceImg from '../assets/sauces/garlic.webp';
import bbqSauceImg from '../assets/sauces/bbq.webp';
import honeyMustardImg from '../assets/sauces/honey-mustard.webp';
import burgerSauceImg from '../assets/sauces/burger.webp';

const FALLBACK_IMAGES_BY_SLUG: Record<string, string> = {
  classic: '/images/shawarma/classic.webp',
  'cheese-shawarma': '/images/shawarma/cheese.webp',
  spicy: '/images/shawarma/spicy.webp',
  falafel: '/images/shawarma/falafel.webp',
  'shava-cola': '/images/drinks/shava-cola.webp',
  'ayran-morning': '/images/drinks/ayran.webp',
  'kompot-zina': '/images/drinks/kompot.webp',
  'kvas-dvor': '/images/drinks/kvas.webp',
};

export function resolveItemImage(slug: string | null, photoUrl: string): string {
  if (photoUrl && photoUrl.trim()) return photoUrl.trim();
  if (slug && FALLBACK_IMAGES_BY_SLUG[slug]) return FALLBACK_IMAGES_BY_SLUG[slug];
  return '';
}

export const SIZES: SizeOption[] = [
  { id: 'std', label: 'Стандарт', priceDelta: 0 },
  { id: 'big', label: 'Большая', priceDelta: 15 },
  { id: 'xl', label: 'XL', priceDelta: 30 },
];

export const SAUCES: SauceOption[] = [
  {
    id: 'garlic',
    label: 'Чесночный',
    description:
      'Классический нежный соус на основе сметаны и майонеза с ароматным свежим чесноком, щепоткой пряных трав и каплей лимонного сока.',
    price: 7,
    image: garlicSauceImg,
  },
  {
    id: 'bbq',
    label: 'Барбекю',
    description:
      'Густой томатный соус с насыщенным ароматом дымка, лёгкой сладостью и приятным пряным послевкусием.',
    price: 7,
    image: bbqSauceImg,
  },
  {
    id: 'honey-mustard',
    label: 'Горчично-медовый',
    description:
      'Сбалансированное сочетание мягкой сладости натурального мёда и лёгкой пикантности зернистой горчицы.',
    price: 8,
    image: honeyMustardImg,
  },
  {
    id: 'burger',
    label: 'Бургерный',
    description:
      'Фирменный сливочно-томатный соус с мелко рублеными маринованными огурчиками, луком и специями.',
    price: 8,
    image: burgerSauceImg,
  },
];
