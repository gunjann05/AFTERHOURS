
import api from "./axios";

// Customer profile response from FastAPI
export interface CustomerProfile {
  id: number;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

// Fetch logged-in customer's profile
export const getCustomerProfile =
  async (): Promise<CustomerProfile> => {
    const response = await api.get<CustomerProfile>(
      "/auth/me"
    );

    return response.data;
  };
