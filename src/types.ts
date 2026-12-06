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

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  category: string;
  image: string;
  inStock: boolean;
  isHidden: boolean;
}

export interface StoredCartEntry {
  key: string;
  itemId: string;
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

export interface OrderItemSnapshot {
  name: string;
  sizeLabel: string;
  sauces: string[];
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  items: OrderItemSnapshot[];
  total: number;
  status: OrderStatus;
  deliveryType: DeliveryType;
  address: string;
  phone: string;
  comment: string;
  customerName: string;
  createdAt: string;
}
