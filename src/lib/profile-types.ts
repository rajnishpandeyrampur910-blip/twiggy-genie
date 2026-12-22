export const deliveryCities = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"] as const;
export const issueReasons = ["Wrong item", "Missing dish", "Quality/Spill issue"] as const;
export type SavedAddress = { id: string; street: string; area: string; city: string; isDefault: boolean };
export type Refund = {
  id: string; orderId: string; amountPaise: number; feePaise: number; reason: string;
  dishSummary: string; destination: string; createdAt: string;
};
export type RefundList = { balancePaise: number; refunds: Refund[] };
export type WishlistDish = { dishId: string; name: string; price: number; restaurantId: string; restaurantName: string; compatible: boolean };
