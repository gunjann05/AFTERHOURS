
import api from "./axios";

// Backend checkout request
export interface CheckoutPayload {
  address_id: number;
  idempotency_key: string;
}

// Backend checkout response
export interface CheckoutResponse {
  message: string;
  order_id: number;
  order_number: string;
  status: string;
  subtotal: string;
  shipping_cost: string;
  total: string;
  total_items: number;
}

// Place a pending order
export const placeOrder = async (
  data: CheckoutPayload
): Promise<CheckoutResponse> => {
  const response = await api.post<CheckoutResponse>(
    "/orders/checkout",
    data
  );

  return response.data;
};



// One purchased sneaker in an order
export interface OrderItem {
  product_name: string;
  colorway: string;
  size: string;
  sku: string;
  quantity: number;
  unit_price: string;
  line_total: string;
}

// Complete order details from backend
export interface OrderDetails {
  order_id: number;
  order_number: string;
  status: string;
  subtotal: string;
  shipping_cost: string;
  total: string;

  shipping_address: {
    full_name: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };

  items: OrderItem[];
}

// Fetch a customer's order details
export const getOrderDetails = async (
  orderId: number
): Promise<OrderDetails> => {
  const response = await api.get<OrderDetails>(
    `/orders/${orderId}`
  );

  return response.data;
};



export interface OrderSummary {
  order_id: number;
  order_number: string;
  status: string;
  total: string;
  created_at: string;
}

export const getMyOrders = async (): Promise<OrderSummary[]> => {
  const response = await api.get<OrderSummary[]>("/orders/my");
  return response.data;
};
