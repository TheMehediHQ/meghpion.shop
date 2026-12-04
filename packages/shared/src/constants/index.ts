export const BRAND = {
  name: 'Meghpeon',
  nameBn: 'মেঘপিয়ন',
  domain: 'meghpeon.shop',
  tagline: 'ভালোবাসা পৌঁছে যাক উপহারে।',
  taglineEn: 'Delivering love wrapped in gifts.',
  currency: 'BDT',
  currencySymbol: '৳',
  supportPhone: '01789335268',
  supportPhoneDisplay: '+8801789335268',
  supportEmail: 'support@meghpeon.shop',
  address: 'Dhaka, Bangladesh',
} as const;

export const PRODUCT_CATEGORIES = [
  { id: 'custom-gifts', nameEn: 'Custom Gifts', nameBn: 'কাস্টম উপহার' },
  { id: 'cakes-pastries', nameEn: 'Cakes & Pastries', nameBn: 'কেক ও পেস্ট্রি' },
  { id: 'mens-accessories', nameEn: "Men's Accessories", nameBn: 'পুরুষদের অ্যাক্সেসরিজ' },
  { id: 'chocolates', nameEn: 'Chocolates', nameBn: 'চকলেট ও মিষ্টি' },
  { id: 'flowers', nameEn: 'Flowers', nameBn: 'ফুল ও তোড়া' },
  { id: 'womens-jewellery', nameEn: "Women's Jewellery", nameBn: 'নারীদের গহনা' },
  { id: 'combo-gift-box', nameEn: 'Combo Gift Box', nameBn: 'কম্বো গিফট বক্স' },
  { id: 'others', nameEn: 'Others', nameBn: 'অন্যান্য উপহার' },
] as const;

export const BD_DIVISIONS = [
  'Dhaka',
  'Chattogram',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Sylhet',
  'Rangpur',
  'Mymensingh',
] as const;

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
] as const;

export const PAYMENT_STATUSES = [
  'pending',
  'paid',
  'failed',
  'refunded',
] as const;

export const PAYMENT_METHODS = [
  'cod', // Cash on Delivery
  'bkash',
  'nagad',
  'card',
] as const;

export const USER_ROLES = ['customer', 'employee', 'admin', 'moderator'] as const;

export const DELIVERY_DEFAULTS = {
  insideDhakaFee: 60,
  outsideDhakaFee: 120,
  freeDeliveryThreshold: 2000,
  giftWrapFee: 100,
} as const;

export const CUSTOM_HAMPER_BOX_PRICES: Record<string, number> = {
  'pine-wood-box': 450,
  'heritage-kraft-box': 250,
  'royal-burgundy-box': 550,
  'nakshi-kantha-pouch': 200,
};

export interface DeliveryRateConfig {
  deliveryFeeDhaka: number;
  deliveryFeeOutside: number;
  freeDeliveryThreshold: number;
}

export function calculateDeliveryFee(
  division: string,
  subtotal: number,
  config: DeliveryRateConfig = {
    deliveryFeeDhaka: DELIVERY_DEFAULTS.insideDhakaFee,
    deliveryFeeOutside: DELIVERY_DEFAULTS.outsideDhakaFee,
    freeDeliveryThreshold: DELIVERY_DEFAULTS.freeDeliveryThreshold,
  }
): number {
  if (config.freeDeliveryThreshold > 0 && subtotal >= config.freeDeliveryThreshold) {
    return 0;
  }
  return division === 'Dhaka' ? config.deliveryFeeDhaka : config.deliveryFeeOutside;
}
