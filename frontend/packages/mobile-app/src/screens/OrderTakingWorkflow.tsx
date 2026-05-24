```typescript
import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { MenuItem, Table, OrderItem, OrderStatus } from '../../shared/types'; // Assuming shared types
import { fetchTables, fetchMenuItems, createOrder } from '../api'; // Assuming API calls

interface OrderTakingWorkflowProps {
  tenantId: string;
  waiterId: string;
}

const OrderTakingWorkflow: React.FC<OrderTakingWorkflowProps> = ({ tenantId, waiterId }) => {
  const [tables, setTables] = useState<Table[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const fetchedTables = await fetchTables(tenantId);
        setTables(fetchedTables);
        const fetchedMenuItems = await fetchMenuItems(tenantId);
        setMenuItems(fetchedMenuItems);
      } catch (error) {
        console.error('Failed to load initial data:', error);
        Alert.alert('Error', 'Failed to load data. Please try again.');
      }
    };
    loadData();
  }, [tenantId]);

  const categories = Array.from(new Set(menuItems.map(item => item.category)));

  const filteredMenuItems = selectedCategory
    ? menuItems.filter(item => item.category === selectedCategory)
    : menuItems;

  const handleAddItemToOrder = (item: MenuItem) => {
    setCurrentOrderItems(prevItems => {
      const existingItem = prevItems.find(orderItem => orderItem.item_id === item.id);
      if (existingItem) {
        return prevItems.map(orderItem =>
          orderItem.item_id === item.id
            ? { ...orderItem, quantity: orderItem.quantity + 1 }
            : orderItem
        );
      } else {
        return [...prevItems, { item_id: item.id, quantity: 1, unit_price: item.price }];
      }
    });
  };

  const handleRemoveItemFromOrder = (itemId: string) => {
    setCurrentOrderItems(prevItems => {
      const existingItem = prevItems.find(orderItem => orderItem.item_id === itemId);
      if (existingItem && existingItem.quantity > 1) {
        return prevItems.map(orderItem =>
          orderItem.item_id === itemId
            ? { ...orderItem, quantity: orderItem.quantity - 1 }
            : orderItem
        );
      } else {
        return prevItems.filter(orderItem => orderItem.item_id !== itemId);
      }
    });
  };

  const handleSendOrderToKitchen = async () => {
    if (!selectedTable) {
      Alert.alert('Error', 'Please select a table first.');
      return;
    }
    if (currentOrderItems.length === 0) {
      Alert.alert('Error', 'Order is empty. Please add items.');
      return;
    }

    const subtotal = currentOrderItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
    const tax = subtotal * 0.15; // Assuming 15% VAT
    const grandTotal = subtotal + tax;

    try {
      const orderData = {
        tenant_id: tenantId,
        table_number: selectedTable.number,
        waiter_id: waiterId,
        subtotal,
        tax,
        discount: 0,
        grand_total: grandTotal,
        status: 'kitchen' as OrderStatus, // Sent to kitchen
        order_type: 'dine_in',
        order_items: currentOrderItems,
      };
      await createOrder(orderData);
      Alert.alert('Success', `Order for Table ${selectedTable.number} sent to kitchen!`);
      setCurrentOrderItems([]);
      setSelectedTable(null);
    } catch (error) {
      console.error('Failed to send order to kitchen:', error);
      Alert.alert('Error', 'Failed to send order. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Order Taking</Text>

      {/* Table Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Select Table:</Text>
        <FlatList
          horizontal
          data={tables}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.tableButton, selectedTable?.id === item.id && styles.selectedTableButton]}
              onPress={() => setSelectedTable(item)}
            >
              <Text style={styles.tableButtonText}>Table {item.number}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Menu Categories */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Categories:</Text>
        <FlatList
          horizontal
          data={['All', ...categories]}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.categoryButton, selectedCategory === item && styles.selectedCategoryButton]}
              onPress={() => setSelectedCategory(item === 'All' ? null : item)}
            >
              <Text style={styles.categoryButtonText}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Menu Items */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Menu Items:</Text>
        <FlatList
          data={filteredMenuItems}
          keyExtractor={(item) => item.id}
          numColumns={2}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.menuItemCard} onPress={() => handleAddItemToOrder(item)}>
              <Text style={styles.menuItemName}>{item.name}</Text>
              <Text style={styles.menuItemPrice}>${item.price.toFixed(2)}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Current Order Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Order ({selectedTable ? `Table ${selectedTable.number}` : 'No Table Selected'}):</Text>
        {currentOrderItems.length === 0 ? (
          <Text>No items in order.</Text>
        ) : (
          <FlatList
            data={currentOrderItems}
            keyExtractor={(item) => item.item_id}
            renderItem={({ item }) => {
              const menuItem = menuItems.find(mi => mi.id === item.item_id);
              return (
                <View style={styles.orderItemRow}>
                  <Text>{menuItem?.name || 'Unknown Item'} x {item.quantity}</Text>
                  <TouchableOpacity onPress={() => handleRemoveItemFromOrder(item.item_id)} style={styles.removeButton}>
                    <Text style={styles.removeButtonText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />
        )}
        <TouchableOpacity
          style={styles.sendOrderButton}
          onPress={handleSendOrderToKitchen}
          disabled={!selectedTable || currentOrderItems.length === 0}
        >
          <Text style={styles.sendOrderButtonText}>Send to Kitchen</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f8f8f8',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  tableButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    backgroundColor: '#e0e0e0',
    marginRight: 10,
  },
  selectedTableButton: {
    backgroundColor: '#4CAF50',
  },
  tableButtonText: {
    color: '#333',
    fontWeight: 'bold',
  },
  categoryButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    marginRight: 10,
  },
  selectedCategoryButton: {
    backgroundColor: '#2196F3',
  },
  categoryButtonText: {
    color: '#333',
  },
  menuItemCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
    flex: 1,
    margin: 5,
    alignItems: 'center',
  },
  menuItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  menuItemPrice: {
    fontSize: 14,
    color: '#666',
  },
  orderItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 5,
    marginBottom: 8,
  },
  removeButton: {
    backgroundColor: '#f44336',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
  },
  removeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  sendOrderButton: {
    backgroundColor: '#007bff',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  sendOrderButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default OrderTakingWorkflow;
```
