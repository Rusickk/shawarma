import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { resolveItemImage, SAUCES, SIZES } from '../data/menu';
import { fetchMe, fetchMenu } from '../lib/api';
import {
  applyTheme,
  getInitialTheme,
  hapticImpact,
  type ThemeMode,
} from '../lib/telegram';
import type {
  ApiCategory,
  ApiUser,
  MenuItem,
  ResolvedCartItem,
  StoredCartEntry,
} from '../types';

const CART_STORAGE_KEY = 'shawarma_cart_v2';

interface StoreContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  user: ApiUser | null;
  authLoading: boolean;
  authError: string | null;
  retryAuth: () => void;
  categories: ApiCategory[];
  menu: MenuItem[];
  menuLoading: boolean;
  menuError: string | null;
  reloadMenu: () => Promise<void>;
  cart: ResolvedCartItem[];
  cartCount: number;
  cartTotal: number;
  addToCart: (itemId: number, sizeId: string, sauceIds: string[]) => void;
  updateQty: (key: string, delta: number) => void;
  clearCart: () => void;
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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [storedCart, setStoredCart] = useState<StoredCartEntry[]>(loadStoredCart);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(storedCart));
  }, [storedCart]);

  const loadAuthAndMenu = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    setMenuLoading(true);
    setMenuError(null);
    try {
      const meRes = await fetchMe();
      setUser(meRes.user);
      setAuthLoading(false);

      const menuRes = await fetchMenu(false);
      setCategories(menuRes.categories);
      setMenu(
        menuRes.items.map((item) => ({
          ...item,
          image: resolveItemImage(item.slug, item.photoUrl),
        }))
      );
      setMenuLoading(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось подключиться к серверу';
      setAuthLoading(false);
      setMenuLoading(false);
      setAuthError(msg);
      setMenuError(msg);
    }
  }, []);

  const reloadMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError(null);
    try {
      const menuRes = await fetchMenu(false);
      setCategories(menuRes.categories);
      setMenu(
        menuRes.items.map((item) => ({
          ...item,
          image: resolveItemImage(item.slug, item.photoUrl),
        }))
      );
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : 'Не удалось загрузить меню');
    } finally {
      setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAuthAndMenu();
  }, [loadAuthAndMenu]);

  // Remove cart entries for items that no longer exist in fresh menu
  useEffect(() => {
    if (menuLoading || menuError || menu.length === 0) return;
    const validIds = new Set(menu.map((m) => m.id));
    setStoredCart((prev) => {
      const filtered = prev.filter((c) => validIds.has(c.itemId));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [menu, menuLoading, menuError]);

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
      const isShawarma = item.categoryName === 'Шаверма';
      const isClassic = item.slug === 'classic';
      const size = isShawarma
        ? (SIZES.find((s) => s.id === entry.sizeId) ?? SIZES[0])
        : SIZES[0];
      const sauces = isClassic
        ? SAUCES.filter((s) => entry.sauceIds.includes(s.id))
        : [];
      const saucesSum = sauces.reduce((sum, s) => sum + s.price, 0);
      const unitPrice = item.price + (isShawarma ? size.priceDelta : 0) + saucesSum;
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

  function addToCart(itemId: number, sizeId: string, sauceIds: string[]) {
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

  function clearCart() {
    setStoredCart([]);
  }

  return (
    <StoreContext.Provider
      value={{
        theme,
        toggleTheme,
        user,
        authLoading,
        authError,
        retryAuth: () => void loadAuthAndMenu(),
        categories,
        menu,
        menuLoading,
        menuError,
        reloadMenu,
        cart,
        cartCount,
        cartTotal,
        addToCart,
        updateQty,
        clearCart,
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
