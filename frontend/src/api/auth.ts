
import api from "./axios";

// Login request
interface LoginCredentials {
  email: string;
  password: string;
}

// Login response
interface LoginResponse {
  access_token: string;
  token_type: string;
}

// Registration request
export interface RegisterCredentials {
  full_name: string;
  email: string;
  password: string;
}

// Login customer
export const loginCustomer = async (
  credentials: LoginCredentials
): Promise<void> => {
  const response = await api.post<LoginResponse>(
    "/auth/login",
    credentials
  );

  localStorage.setItem(
    "access_token",
    response.data.access_token
  );
};

// Register new customer
export const registerCustomer = async (
  credentials: RegisterCredentials
): Promise<void> => {
  await api.post("/auth/register", credentials);
};
