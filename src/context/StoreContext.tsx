import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { INITIAL_MENU_ITEMS, SAUCES, SIZES } from '../data/menu';
import { applyTheme, getInitialTheme, getTelegramUser, hapticImpact, hapticSuccess, type ThemeMode } from '../lib/telegram';
import type {
  DeliveryType,
  MenuItem,
  Order,
  OrderStatus,
  ResolvedCartItem,
  StoredCartEntry,
} from '../types';

const CART_STORAGE_KEY = 'shawarma_cart_v1';
const ORDERS_STORAGE_KEY = 'shawarma_orders_v1';

interface StoreContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  menu: MenuItem[];
  categories: string[];
  cart: ResolvedCartItem[];
  cartCount: number;
  cartTotal: number;
  orders: Order[];
  addToCart: (itemId: string, sizeId: string, sauceIds: string[]) => void;
  updateQty: (key: string, delta: number) => void;
  placeOrder: (params: {
    deliveryType: DeliveryType;
    address: string;
    phone: string;
    comment: string;
  }) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  toggleItemStock: (itemId: string) => void;
  toggleItemHidden: (itemId: string) => void;
  updateItemPrice: (itemId: string, price: number) => void;
  addMenuItem: (item: Omit<MenuItem, 'id' | 'inStock' | 'isHidden'>) => void;
  updateMenuItem: (itemId: string, patch: Partial<MenuItem>) => void;
  addCategory: (name: string) => void;
  removeCategory: (name: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadStoredCart(): StoredCartEntry[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredOrders(): Order[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [categories, setCategories] = useState<string[]>(['Шаверма', 'Напитки']);
  const [storedCart, setStoredCart] = useState<StoredCartEntry[]>(loadStoredCart);
  const [orders, setOrders] = useState<Order[]>(loadStoredOrders);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(storedCart));
  }, [storedCart]);

  useEffect(() => {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      return next;
    });
  };

  const cart = useMemo<ResolvedCartItem[]>(() => {
    const resolved: ResolvedCartItem[] = [];
    for (const entry of storedCart) {
      const item = menu.find((m) => m.id === entry.itemId && !m.isHidden);
      if (!item) continue;
      const size = SIZES.find((s) => s.id === entry.sizeId) ?? SIZES[0];
      const sauces = SAUCES.filter((s) => entry.sauceIds.includes(s.id));
      const saucesSum = sauces.reduce((sum, s) => sum + s.price, 0);
      const unitPrice = item.basePrice + size.priceDelta + saucesSum;
      resolved.push({
        key: entry.key,
        item,
        size,
        sauces,
        quantity: entry.quantity,
        unitPrice,
      });
    }
    return resolved;
  }, [storedCart, menu]);

  const cartCount = useMemo(() => cart.reduce((sum, c) => sum + c.quantity, 0), [cart]);
  const cartTotal = useMemo(
    () => cart.reduce((sum, c) => sum + c.unitPrice * c.quantity, 0),
    [cart]
  );

  function addToCart(itemId: string, sizeId: string, sauceIds: string[]) {
    const sortedSauces = [...sauceIds].sort();
    const key = `${itemId}-${sizeId}-${sortedSauces.join(',')}`;
    hapticImpact('light');
    setStoredCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { key, itemId, sizeId, sauceIds: sortedSauces, quantity: 1 }];
    });
  }

  function updateQty(key: string, delta: number) {
    hapticImpact('light');
    setStoredCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  function placeOrder(params: {
    deliveryType: DeliveryType;
    address: string;
    phone: string;
    comment: string;
  }): Order {
    const user = getTelegramUser();
    const newOrder: Order = {
      id: String(Math.floor(1000 + Math.random() * 9000)),
      items: cart.map((c) => ({
        name: c.item.name,
        sizeLabel: c.size.label,
        sauces: c.sauces.map((s) => s.label),
        quantity: c.quantity,
        unitPrice: c.unitPrice,
      })),
      total: cartTotal,
      status: 'new',
      deliveryType: params.deliveryType,
      address: params.deliveryType === 'delivery' ? params.address.trim() : '',
      phone: params.phone.trim(),
      comment: params.comment.trim(),
      customerName: user.first_name,
      createdAt: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    };
    setOrders((prev) => [newOrder, ...prev]);
    setStoredCart([]);
    hapticSuccess();
    return newOrder;
  }

  function updateOrderStatus(orderId: string, status: OrderStatus) {
    hapticImpact('light');
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }

  function toggleItemStock(itemId: string) {
    setMenu((prev) =>
      prev.map((m) => (m.id === itemId ? { ...m, inStock: !m.inStock } : m))
    );
  }

  function toggleItemHidden(itemId: string) {
    setMenu((prev) =>
      prev.map((m) => (m.id === itemId ? { ...m, isHidden: !m.isHidden } : m))
    );
  }

  function updateItemPrice(itemId: string, price: number) {
    if (!Number.isFinite(price) || price <= 0) return;
    setMenu((prev) =>
      prev.map((m) => (m.id === itemId ? { ...m, basePrice: Math.round(price) } : m))
    );
  }

  function addMenuItem(item: Omit<MenuItem, 'id' | 'inStock' | 'isHidden'>) {
    const id = `item-${Date.now()}`;
    setMenu((prev) => [...prev, { ...item, id, inStock: true, isHidden: false }]);
    if (!categories.includes(item.category)) {
      setCategories((prev) => [...prev, item.category]);
    }
    hapticSuccess();
  }

  function updateMenuItem(itemId: string, patch: Partial<MenuItem>) {
    setMenu((prev) => prev.map((m) => (m.id === itemId ? { ...m, ...patch } : m)));
  }

  function addCategory(name: string) {
    const trimmed = name.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    setCategories((prev) => [...prev, trimmed]);
    hapticImpact('light');
  }

  function removeCategory(name: string) {
    setCategories((prev) => prev.filter((c) => c !== name));
  }

  return (
    <StoreContext.Provider
      value={{
        theme,
        toggleTheme,
        menu,
        categories,
        cart,
        cartCount,
        cartTotal,
        orders,
        addToCart,
        updateQty,
        placeOrder,
        updateOrderStatus,
        toggleItemStock,
        toggleItemHidden,
        updateItemPrice,
        addMenuItem,
        updateMenuItem,
        addCategory,
        removeCategory,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
