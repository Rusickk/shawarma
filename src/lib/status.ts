import type { DeliveryType, OrderStatus } from '../types';

export const STATUS_FLOW: OrderStatus[] = [
  'new',
  'accepted',
  'cooking',
  'delivering',
  'done',
];

export function getStatusLabel(status: OrderStatus, deliveryType: DeliveryType = 'delivery'): string {
  switch (status) {
    case 'new':
      return 'Новый';
    case 'accepted':
      return 'Принят';
    case 'cooking':
      return 'Готовится';
    case 'delivering':
      return deliveryType === 'pickup' ? 'Готов к выдаче' : 'В пути';
    case 'done':
      return deliveryType === 'pickup' ? 'Выдан' : 'Доставлен';
    case 'cancelled':
      return 'Отменён';
  }
}

export function getNextStatus(status: OrderStatus): OrderStatus | null {
  const idx = STATUS_FLOW.indexOf(status);
  if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[idx + 1];
}
