insert into categories (name, sort, is_hidden) values
  ('Шаверма', 1, false),
  ('Напитки', 2, false)
on conflict (name) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'classic', id, 'Классическая шаверма', 'Курица на углях и свежие овощи в тонком лаваше.', '/images/shawarma/classic.webp', 65, true, false, 1
from categories where name = 'Шаверма'
on conflict (slug) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'cheese-shawarma', id, 'Сырная шаверма', 'Курица, двойной чеддер и моцарелла в тонком лаваше.', '/images/shawarma/cheese.webp', 78, true, false, 2
from categories where name = 'Шаверма'
on conflict (slug) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'spicy', id, 'Острая Мексиканская', 'Курица, халапеньо, кукуруза и красный лук в тонком лаваше.', '/images/shawarma/spicy.webp', 75, true, false, 3
from categories where name = 'Шаверма'
on conflict (slug) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'falafel', id, 'Вегетарианская с фалафелем', 'Хрустящий фалафель, свежие овощи и хумус в тонком лаваше.', '/images/shawarma/falafel.webp', 60, true, false, 4
from categories where name = 'Шаверма'
on conflict (slug) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'shava-cola', id, 'Шава-Кола', 'Та самая ледяная чёрная газировка из холодильника — идеально к сочной шаверме.', '/images/drinks/shava-cola.webp', 18, true, false, 1
from categories where name = 'Напитки'
on conflict (slug) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'ayran-morning', id, 'Айран «Утренний»', 'Освежающий кисломолочный эликсир, возвращает к жизни после острой Мексиканской.', '/images/drinks/ayran.webp', 20, true, false, 2
from categories where name = 'Напитки'
on conflict (slug) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'kompot-zina', id, 'Компот от тёти Зины', 'Секретный ягодный микс из сухофруктов, сваренный с душой в 5 утра.', '/images/drinks/kompot.webp', 15, true, false, 3
from categories where name = 'Напитки'
on conflict (slug) do nothing;

insert into menu_items (slug, category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select 'kvas-dvor', id, 'Квас «Дворовой»', 'Бодрящий хлебный квас с пузырьками — прямо как из той самой жёлтой бочки.', '/images/drinks/kvas.webp', 17, true, false, 4
from categories where name = 'Напитки'
on conflict (slug) do nothing;
