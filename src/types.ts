export interface ShoppingItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: string;
  notes: string;
  createdAt: string;
}

export interface ShoppingSession {
  id: string;
  establishment: string;
  budget: number;
  date: string;
  items: ShoppingItem[];
}

export type SortField = 'createdAt' | 'name' | 'price' | 'quantity' | 'total';
export type SortOrder = 'asc' | 'desc';

export interface PriceHistoryInfo {
  lastPrice: number | null;
  avgPrice: number | null;
  isCheaper: boolean | null; // null if this is the first time buying
}
