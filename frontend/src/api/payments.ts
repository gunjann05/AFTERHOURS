
import api from "./axios";

// Payment response from FastAPI
export interface MockPayment {
  payment_id: number;
  order_id: number;
  gateway: string;
  amount: string;
  currency: string;
  status: string;
}

// Create payment for a pending order
export const createMockPayment = async (
  orderId: number
): Promise<MockPayment> => {
  const response = await api.post<MockPayment>(
    "/payments/mock/create",
    null,
    {
      params: {
        order_id: orderId,
      },
    }
  );

  return response.data;
};

// Simulate successful or failed payment
export const completeMockPayment = async (
  paymentId: number,
  success: boolean
): Promise<MockPayment> => {
  const response = await api.post<MockPayment>(
    `/payments/mock/${paymentId}/complete`,
    {
      success,
    }
  );

  return response.data;
};
