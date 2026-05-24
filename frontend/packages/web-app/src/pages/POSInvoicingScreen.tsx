```typescript
import React, { useState, useEffect, useMemo } from 'react';
import { MenuItem, OrderItem, OrderStatus } from '../../shared/types'; // Assuming shared types
import { fetchMenuItems, createOrder, updateOrder } from '../api'; // Assuming API calls
import { useCart } from '../hooks/useCart'; // Custom hook for cart management
import { CanAccess } from '../components/Auth/CanAccess'; // RBAC component

interface POSInvoicingScreenProps {
  tenantId: string;
  cashierId: string;
}

const POSInvoicingScreen: React.FC<POSInvoicingScreenProps> = ({ tenantId, cashierId }) => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { cart, addItem, removeItem, updateQuantity, clearCart } = useCart();
  const VAT_RATE = 0.15; // 15% VAT

  useEffect(() => {
    const loadMenuItems = async () => {
      try {
        const items = await fetchMenuItems(tenantId);
        setMenuItems(items);
      } catch (error) {
        console.error('Failed to fetch menu items:', error);
        // Handle error, e.g., show a toast notification
      }
    };
    loadMenuItems();
  }, [tenantId]);

  const categories = useMemo(() => {
    const uniqueCategories = new Set(menuItems.map(item => item.category));
    return Array.from(uniqueCategories);
  }, [menuItems]);

  const filteredMenuItems = useMemo(() => {
    if (!selectedCategory) {
      return menuItems;
    }
    return menuItems.filter(item => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  }, [cart]);

  const tax = useMemo(() => {
    return subtotal * VAT_RATE;
  }, [subtotal]);

  const grandTotal = useMemo(() => {
    // Assuming no discounts for simplicity in this example, but can be added
    return subtotal + tax;
  }, [subtotal, tax]);

  const handlePlaceOrder = async (paymentMethod: 'cash' | 'card') => {
    if (cart.length === 0) {
      alert('Cart is empty. Please add items to place an order.');
      return;
    }

    try {
      const orderData = {
        tenant_id: tenantId,
        cashier_id: cashierId,
        subtotal,
        tax,
        discount: 0, // Placeholder
        grand_total: grandTotal,
        status: 'pending' as OrderStatus,
        order_type: 'dine_in', // Default, can be selected by user
        order_items: cart.map(item => ({
          item_id: item.id,
          quantity: item.quantity,
          unit_price: item.unit_price,
        })),
      };

      const newOrder = await createOrder(orderData);
      console.log('Order placed successfully:', newOrder);
      // Simulate sending to kitchen printer (ESC/POS network protocol)
      sendToKitchenPrinter(newOrder);
      clearCart();
      alert('Order placed and sent to kitchen!');
    } catch (error) {
      console.error('Failed to place order:', error);
      alert('Failed to place order. Please try again.');
    }
  };

  const sendToKitchenPrinter = (order: any) => {
    // This would involve a network request to a local printer server
    // or a direct connection if running on Electron with Node.js capabilities.
    // For a web app, it typically involves a backend service proxying to the printer.
    console.log(`Simulating sending order ${order.id} to kitchen printer...`);
    // Example: fetch('/api/print-kitchen-ticket', { method: 'POST', body: JSON.stringify(order) });
  };

  return (
    <CanAccess role="Cashier">
      <div className="flex h-screen bg-gray-100">
        {/* Left Side: Menu Items */}
        <div className="w-2/3 p-4 overflow-y-auto">
          <h2 className="text-2xl font-bold mb-4">Menu</h2>
          <div className="mb-4">
            <button
              className={`mr-2 px-4 py-2 rounded ${!selectedCategory ? 'bg-blue-500 text-white' : 'bg-gray-300'}`}
              onClick={() => setSelectedCategory(null)}
            >
              All
            </button>
            {categories.map(category => (
              <button
                key={category}
                className={`mr-2 px-4 py-2 rounded ${selectedCategory === category ? 'bg-blue-500 text-white' : 'bg-gray-300'}`}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-4">
            {filteredMenuItems.map(item => (
              <div
                key={item.id}
                className="bg-white p-4 rounded shadow cursor-pointer hover:shadow-lg"
                onClick={() => addItem(item)}
              >
                <h3 className="font-semibold">{item.name}</h3>
                <p className="text-gray-600">${item.price.toFixed(2)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Cart/Invoice Summary */}
        <div className="w-1/3 bg-white p-4 shadow-lg flex flex-col">
          <h2 className="text-2xl font-bold mb-4">Current Order</h2>
          <div className="flex-grow overflow-y-auto">
            {cart.length === 0 ? (
              <p>No items in cart.</p>
            ) : (
              <ul>
                {cart.map(item => (
                  <li key={item.id} className="flex justify-between items-center mb-2">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-sm text-gray-600">${item.unit_price.toFixed(2)} x {item.quantity}</p>
                    </div>
                    <div className="flex items-center">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="px-2 py-1 bg-gray-200 rounded-l">-</button>
                      <span className="px-3 py-1 border-t border-b">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="px-2 py-1 bg-gray-200 rounded-r">+</button>
                      <button onClick={() => removeItem(item.id)} className="ml-2 text-red-500">X</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex justify-between mb-2">
              <span>Subtotal:</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between mb-2">
              <span>VAT (15%):</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg mb-4">
              <span>Grand Total:</span>
              <span>${grandTotal.toFixed(2)}</span>
            </div>
            <button
              className="w-full bg-green-500 text-white py-3 rounded-lg text-xl font-semibold mb-2"
              onClick={() => handlePlaceOrder('cash')}
            >
              Pay with Cash
            </button>
            <button
              className="w-full bg-blue-500 text-white py-3 rounded-lg text-xl font-semibold"
              onClick={() => handlePlaceOrder('card')}
            >
              Pay with Card
            </button>
          </div>
        </div>
      </div>
    </CanAccess>
  );
};

export default POSInvoicingScreen;
```
