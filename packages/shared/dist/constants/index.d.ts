export declare const BRAND: {
    readonly name: "Meghpeon";
    readonly nameBn: "মেঘপিয়ন";
    readonly domain: "meghpeon.shop";
    readonly tagline: "ভালোবাসা পৌঁছে যাক উপহারে।";
    readonly taglineEn: "Delivering love wrapped in gifts.";
    readonly currency: "BDT";
    readonly currencySymbol: "৳";
    readonly supportPhone: "01789335268";
    readonly supportPhoneDisplay: "+8801789335268";
    readonly supportEmail: "support@meghpeon.shop";
    readonly address: "Dhaka, Bangladesh";
};
export declare const PRODUCT_CATEGORIES: readonly [{
    readonly id: "custom-gifts";
    readonly nameEn: "Custom Gifts";
    readonly nameBn: "কাস্টম উপহার";
}, {
    readonly id: "cakes-pastries";
    readonly nameEn: "Cakes & Pastries";
    readonly nameBn: "কেক ও পেস্ট্রি";
}, {
    readonly id: "mens-accessories";
    readonly nameEn: "Men's Accessories";
    readonly nameBn: "পুরুষদের অ্যাক্সেসরিজ";
}, {
    readonly id: "chocolates";
    readonly nameEn: "Chocolates";
    readonly nameBn: "চকলেট ও মিষ্টি";
}, {
    readonly id: "flowers";
    readonly nameEn: "Flowers";
    readonly nameBn: "ফুল ও তোড়া";
}, {
    readonly id: "womens-jewellery";
    readonly nameEn: "Women's Jewellery";
    readonly nameBn: "নারীদের গহনা";
}, {
    readonly id: "combo-gift-box";
    readonly nameEn: "Combo Gift Box";
    readonly nameBn: "কম্বো গিফট বক্স";
}, {
    readonly id: "others";
    readonly nameEn: "Others";
    readonly nameBn: "অন্যান্য উপহার";
}];
export declare const BD_DIVISIONS: readonly ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];
export declare const ORDER_STATUSES: readonly ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"];
export declare const PAYMENT_STATUSES: readonly ["pending", "paid", "failed", "refunded"];
export declare const PAYMENT_METHODS: readonly ["cod", "bkash", "nagad", "card"];
export declare const USER_ROLES: readonly ["customer", "employee", "admin", "moderator"];
export declare const DELIVERY_DEFAULTS: {
    readonly insideDhakaFee: 60;
    readonly outsideDhakaFee: 120;
    readonly freeDeliveryThreshold: 2000;
    readonly giftWrapFee: 100;
};
export declare const CUSTOM_HAMPER_BOX_PRICES: Record<string, number>;
export interface DeliveryRateConfig {
    deliveryFeeDhaka: number;
    deliveryFeeOutside: number;
    freeDeliveryThreshold: number;
}
export declare function calculateDeliveryFee(division: string, subtotal: number, config?: DeliveryRateConfig): number;
//# sourceMappingURL=index.d.ts.map