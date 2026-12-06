export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'cooking'
  | 'delivering'
  | 'done'
  | 'cancelled';

export type DeliveryType = 'delivery' | 'pickup';

export interface SizeOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface SauceOption {
  id: string;
  label: string;
  description: string;
  price: number;
  image: string;
}

export interface ApiUser {
  id: number;
  firstName: string;
  isAdmin: boolean;
}

export interface ApiCategory {
  id: number;
  name: string;
  sort: number;
  isHidden: boolean;
}

export interface ApiMenuItem {
  id: number;
  slug: string | null;
  categoryId: number;
  categoryName: string;
  name: string;
  description: string;
  photoUrl: string;
  price: number;
  isAvailable: boolean;
  isHidden: boolean;
  sort: number;
}

export interface MenuItem extends ApiMenuItem {
  image: string;
}

export interface StoredCartEntry {
  key: string;
  itemId: number;
  sizeId: string;
  sauceIds: string[];
  quantity: number;
}

export interface ResolvedCartItem {
  key: string;
  item: MenuItem;
  size: SizeOption;
  sauces: SauceOption[];
  quantity: number;
  unitPrice: number;
}

export interface ApiOrderItem {
  orderId: number;
  itemId: number | null;
  name: string;
  optionsText: string;
  price: number;
  qty: number;
}

export interface ApiOrder {
  id: number;
  tgUserId: number;
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  address: string;
  comment: string;
  status: OrderStatus;
  total: number;
  notifyError: string | null;
  createdAt: string;
  updatedAt: string;
  items: ApiOrderItem[];
}
