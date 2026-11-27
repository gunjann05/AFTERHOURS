
import api from "./axios";

// Delivery address ka structure
export interface Address {
  id: number;
  label: string;
  full_name: string;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

// New address form data
export type CreateAddressPayload = Omit<Address, "id">;

// Customer ke saved addresses fetch karo
export const getAddresses = async (): Promise<Address[]> => {
  const response = await api.get<Address[]>("/addresses");
  return response.data;
};

// Naya delivery address save karo
export const createAddress = async (
  data: CreateAddressPayload
): Promise<Address> => {
  const response = await api.post<Address>("/addresses", data);
  return response.data;
};
