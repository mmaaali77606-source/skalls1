```typescript
export interface MenuItem {
  id: string;
  tenant_id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  tax_rate: number;
  stock_status: string;
  image_url?: string;
}

export interface OrderItem {
  item_id: string;
  quantity: number;
  unit_price: number;
}

export type OrderStatus = 'pending' | 'kitchen' | 'paid' | 'cancelled';

export interface Order {
  id: string;
  tenant_id: string;
  table_number?: string;
  waiter_id?: string;
  cashier_id?: string;
  subtotal: number;
  tax: number;
  discount: number;
  grand_total: number;
  status: OrderStatus;
  order_type: 'dine_in' | 'takeaway' | 'delivery';
  order_items: OrderItem[];
}

export interface Table {
  id: string;
  number: string;
  status: 'available' | 'occupied';
}
```
