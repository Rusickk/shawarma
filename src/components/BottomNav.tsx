import { ChefHat, ForkKnife, Receipt, ShoppingBag } from '@phosphor-icons/react';
import { useLocation, useNavigate } from 'react-router';
import { useStore } from '../context/StoreContext';
import { hapticSelection } from '../lib/telegram';

export function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { cartCount, user } = useStore();

  const isMenu = pathname === '/' || pathname.startsWith('/item/');
  const isCart = pathname === '/cart';
  const isOrders = pathname.startsWith('/orders');
  const isAdmin = pathname.startsWith('/admin');

  function go(path: string) {
    if (pathname !== path) {
      hapticSelection();
      navigate(path);
    }
  }

  return (
    <>
      <div className="bottom-fade" aria-hidden="true" />
      <nav className="bottom-nav" aria-label="Навигация">
        <button
          type="button"
          className={`nav-btn ${isMenu ? 'active' : ''}`}
          onClick={() => go('/')}
        >
          <ForkKnife size={22} weight={isMenu ? 'fill' : 'regular'} />
          <span>Меню</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${isCart ? 'active' : ''}`}
          onClick={() => go('/cart')}
        >
          <span className="nav-icon-wrap">
            <ShoppingBag size={22} weight={isCart ? 'fill' : 'regular'} />
            {cartCount > 0 && <span className="nav-badge">{cartCount}</span>}
          </span>
          <span>Корзина</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${isOrders ? 'active' : ''}`}
          onClick={() => go('/orders')}
        >
          <Receipt size={22} weight={isOrders ? 'fill' : 'regular'} />
          <span>Заказы</span>
        </button>

        {user?.isAdmin && (
          <button
            type="button"
            className={`nav-btn ${isAdmin ? 'active' : ''}`}
            onClick={() => go('/admin')}
          >
            <ChefHat size={22} weight={isAdmin ? 'fill' : 'regular'} />
            <span>Оператор</span>
          </button>
        )}
      </nav>
    </>
  );
}
