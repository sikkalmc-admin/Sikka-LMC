import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo } from 'react';
import { Order } from '@/types';
import { useAuth } from './AuthContext';

interface OrderContextType {
  orders: Order[];
  addOrder: (order: Partial<Order> & Pick<Order, 'plant' | 'saleOrder' | 'date' | 'consignor' | 'from' | 'consignee' | 'shipToParty' | 'destination' | 'material' | 'quantity' | 'uom'>) => Order;
  updateOrder: (order: Order) => void;
  deleteOrder: (id: string) => void;
  resetToMockData: () => void;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

const mockOrders: Order[] = [
  { id: 'ORD001', plant: 'Delhi Main Plant', saleOrder: 'SO-2026-001', date: '2026-03-20', consignor: 'Sikka Industries & Logistics', from: 'Delhi', consignee: 'Reliance Retail', shipToParty: 'Reliance Warehouse', destination: 'Mumbai', material: 'Food Grains', quantity: 50, uom: 'MT', status: 'Open Order', remainingQty: 50, fleetType: 'Own' },
  { id: 'ORD002', plant: 'Ghaziabad Hub', saleOrder: 'SO-2026-002', date: '2026-03-19', consignor: 'Sikka Industries & Logistics', from: 'Ghaziabad', consignee: 'Amazon Fulfilment', shipToParty: 'Amazon BLR', destination: 'Bangalore', material: 'Electronics', quantity: 1000, uom: 'BOX', status: 'Open Order', remainingQty: 1000, fleetType: 'Contract' },
  { id: 'ORD003', plant: 'Delhi Main Plant', saleOrder: 'SO-2026-003', date: '2026-03-20', consignor: 'Sikka Industries & Logistics', from: 'Delhi', consignee: 'Tata Steel', shipToParty: 'Tata Yard', destination: 'Jamshedpur', material: 'Steel Rods', quantity: 20, uom: 'MT', status: 'Loading', remainingQty: 0, dispatchedQty: 20, vehicleNumber: 'DL01LAC3210', driverMobile: '9876543210', fleetType: 'Market Hired', rate: 1500, freightAmount: 30000 },
  { id: 'ORD004', plant: 'Mumbai Port', saleOrder: 'SO-2026-004', date: '2026-03-18', consignor: 'Sikka Industries & Logistics', from: 'Mumbai', consignee: 'Flipkart Logistics', shipToParty: 'Flipkart Hub', destination: 'Pune', material: 'Consumer Goods', quantity: 500, uom: 'BOX', status: 'In-Transit', remainingQty: 0, dispatchedQty: 500, vehicleNumber: 'MH04DD1234', driverMobile: '9123456789', invoices: [{ invoiceNumber: 'INV-004', material: 'Consumer Goods', package: 500, uom: 'BOX' }], fleetType: 'Own' },
  { id: 'ORD005', plant: 'Delhi Main Plant', saleOrder: 'SO-2026-005', date: '2026-03-15', consignor: 'Sikka Industries & Logistics', from: 'Delhi', consignee: 'Maruti Suzuki', shipToParty: 'Maruti Plant', destination: 'Gurgaon', material: 'Auto Parts', quantity: 100, uom: 'PCS', status: 'Closed', remainingQty: 0, dispatchedQty: 100, vehicleNumber: 'HR55AC9988', driverMobile: '9988776655', invoices: [{ invoiceNumber: 'INV-001', material: 'Auto Parts', package: 100, uom: 'PCS' }], fleetType: 'Contract' },
  { id: 'ORD006', plant: 'Ghaziabad Hub', saleOrder: 'SO-2026-006', date: '2026-03-17', consignor: 'Sikka Industries & Logistics', from: 'Ghaziabad', consignee: 'BigBasket', shipToParty: 'BB Warehouse', destination: 'Noida', material: 'Groceries', quantity: 200, uom: 'KG', status: 'In-Transit', remainingQty: 0, dispatchedQty: 200, vehicleNumber: 'UP12BT2177', driverMobile: '9811223344', invoices: [{ invoiceNumber: 'INV-006', material: 'Groceries', package: 200, uom: 'KG' }], transporterName: 'Sikka Logistics', fleetType: 'Market Hired', rate: 50, freightAmount: 10000 },
  { id: 'ORD007', plant: 'Mumbai Port', saleOrder: 'SO-2026-007', date: '2026-03-20', consignor: 'Sikka Industries & Logistics', from: 'Mumbai', consignee: 'Zomato Hyperpure', shipToParty: 'Zomato BLR', destination: 'Bangalore', material: 'Vegetables', quantity: 300, uom: 'KG', status: 'Loading', remainingQty: 0, dispatchedQty: 300, vehicleNumber: 'KA01HH4455', driverMobile: '9844332211', fleetType: 'Own' },
  { id: 'ORD008', plant: 'Delhi Main Plant', saleOrder: 'SO-2026-008', date: '2026-03-20', consignor: 'Sikka Industries & Logistics', from: 'Delhi', consignee: 'Samsung India', shipToParty: 'Samsung Noida', destination: 'Noida', material: 'Mobiles', quantity: 5000, uom: 'PCS', status: 'Open Order', remainingQty: 5000, fleetType: 'Contract' },
];

const STORAGE_KEY = 'user_data_orders';

export function OrderProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>(() => {
    const storedData = localStorage.getItem(STORAGE_KEY);
    if (storedData) {
      try {
        return JSON.parse(storedData);
      } catch (e) {
        console.error('Failed to parse stored orders', e);
      }
    }
    return mockOrders;
  });

  useEffect(() => {
    const fortyDaysAgo = new Date();
    fortyDaysAgo.setDate(fortyDaysAgo.getDate() - 40);
    
    const validOrders = orders.filter(order => {
      const orderDate = new Date(order.date);
      return orderDate >= fortyDaysAgo;
    });

    if (validOrders.length !== orders.length) {
      setOrders(validOrders);
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return orders;
    }
    return orders.filter(order => 
      user.plantAccess.some(ap => ap.toLowerCase() === (order.plant || '').toLowerCase())
    );
  }, [orders, user]);

  const addOrder = (newOrderData: Partial<Order> & Pick<Order, 'plant' | 'saleOrder' | 'date' | 'consignor' | 'from' | 'consignee' | 'shipToParty' | 'destination' | 'material' | 'quantity' | 'uom'>) => {
    const newOrder: Order = {
      status: 'Open Order',
      remainingQty: newOrderData.quantity,
      timestamp: new Date().toISOString(),
      ...newOrderData,
      id: newOrderData.id || newOrderData.saleOrder,
    };
    setOrders(prev => [newOrder, ...prev]);
    return newOrder;
  };

  const updateOrder = (updatedOrder: Order) => {
    setOrders(orders.map(o => o.id === updatedOrder.id ? updatedOrder : o));
  };

  const deleteOrder = (id: string) => {
    setOrders(orders.filter(o => o.id !== id));
  };

  const resetToMockData = () => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to reset all user data to mock data? This cannot be undone.')) {
        return;
      }
    }
    setOrders(mockOrders);
  };

  return (
    <OrderContext.Provider value={{ orders: filteredOrders, addOrder, updateOrder, deleteOrder, resetToMockData }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const context = useContext(OrderContext);
  if (context === undefined) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return context;
}
