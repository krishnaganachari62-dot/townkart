export const ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'PICKED_UP',
  'REJECTED',
  'CANCELLED',
];

export const TERMINAL_STATUSES = ['DELIVERED', 'PICKED_UP', 'REJECTED', 'CANCELLED'];

export function canMerchantTransition(currentStatus, nextStatus, fulfillmentType) {
  const map = {
    PLACED: ['ACCEPTED', 'REJECTED'],
    ACCEPTED: ['PREPARING', 'REJECTED'],
    PREPARING: fulfillmentType === 'pickup' ? ['READY_FOR_PICKUP'] : ['OUT_FOR_DELIVERY'],
    READY_FOR_PICKUP: ['PICKED_UP'],
    OUT_FOR_DELIVERY: ['DELIVERED'],
  };
  return (map[currentStatus] || []).includes(nextStatus);
}

export function canDeliveryTransition(currentStatus, nextStatus) {
  const map = {
    ACCEPTED: ['OUT_FOR_DELIVERY'],
    PREPARING: ['OUT_FOR_DELIVERY'],
    OUT_FOR_DELIVERY: ['DELIVERED'],
  };
  return (map[currentStatus] || []).includes(nextStatus);
}
