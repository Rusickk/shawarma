import type { MenuItem, SauceOption, SizeOption } from '../types';
import classicImg from '../assets/shawarma/classic.webp';
import cheeseImg from '../assets/shawarma/cheese.webp';
import spicyImg from '../assets/shawarma/spicy.webp';
import falafelImg from '../assets/shawarma/falafel.webp';
import shavaColaImg from '../assets/drinks/shava-cola.webp';
import ayranImg from '../assets/drinks/ayran.webp';
import kompotImg from '../assets/drinks/kompot.webp';
import kvasImg from '../assets/drinks/kvas.webp';
import garlicSauceImg from '../assets/sauces/garlic.webp';
import bbqSauceImg from '../assets/sauces/bbq.webp';
import honeyMustardImg from '../assets/sauces/honey-mustard.webp';
import burgerSauceImg from '../assets/sauces/burger.webp';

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

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    id: 'classic',
    name: 'Классическая шаверма',
    description: 'Курица на углях и свежие овощи в тонком лаваше.',
    basePrice: 65,
    category: 'Шаверма',
    image: classicImg,
    inStock: true,
    isHidden: false,
  },
  {
    id: 'cheese-shawarma',
    name: 'Сырная шаверма',
    description: 'Курица, двойной чеддер и моцарелла в тонком лаваше.',
    basePrice: 78,
    category: 'Шаверма',
    image: cheeseImg,
    inStock: true,
    isHidden: false,
  },
  {
    id: 'spicy',
    name: 'Острая Мексиканская',
    description: 'Курица, халапеньо, кукуруза и красный лук в тонком лаваше.',
    basePrice: 75,
    category: 'Шаверма',
    image: spicyImg,
    inStock: true,
    isHidden: false,
  },
  {
    id: 'falafel',
    name: 'Вегетарианская с фалафелем',
    description: 'Хрустящий фалафель, свежие овощи и хумус в тонком лаваше.',
    basePrice: 60,
    category: 'Шаверма',
    image: falafelImg,
    inStock: true,
    isHidden: false,
  },
  {
    id: 'shava-cola',
    name: 'Шава-Кола',
    description: 'Та самая ледяная чёрная газировка из холодильника — идеально к сочной шаверме.',
    basePrice: 18,
    category: 'Напитки',
    image: shavaColaImg,
    inStock: true,
    isHidden: false,
  },
  {
    id: 'ayran-morning',
    name: 'Айран «Утренний»',
    description: 'Освежающий кисломолочный эликсир, возвращает к жизни после острой Мексиканской.',
    basePrice: 20,
    category: 'Напитки',
    image: ayranImg,
    inStock: true,
    isHidden: false,
  },
  {
    id: 'kompot-zina',
    name: 'Компот от тёти Зины',
    description: 'Секретный ягодный микс из сухофруктов, сваренный с душой в 5 утра.',
    basePrice: 15,
    category: 'Напитки',
    image: kompotImg,
    inStock: true,
    isHidden: false,
  },
  {
    id: 'kvas-dvor',
    name: 'Квас «Дворовой»',
    description: 'Бодрящий хлебный квас с пузырьками — прямо как из той самой жёлтой бочки.',
    basePrice: 17,
    category: 'Напитки',
    image: kvasImg,
    inStock: true,
    isHidden: false,
  },
];
