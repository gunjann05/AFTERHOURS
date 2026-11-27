
import api from "./axios";

// One saved product in the customer's wishlist
export interface WishlistItem {
  id: number;
  product_id: number;
  product_name: string;
}

// Response from GET /wishlist
export interface WishlistResponse {
  items: WishlistItem[];
  total_items: number;
}

// Get all saved products
export const getWishlist = async (): Promise<WishlistResponse> => {
  const response = await api.get<WishlistResponse>("/wishlist");
  return response.data;
};

// Save a product to wishlist
export const addToWishlist = async (productId: number) => {
  const response = await api.post("/wishlist/items", {
    product_id: productId,
  });

  return response.data;
};

// Remove a product from wishlist
export const removeFromWishlist = async (productId: number) => {
  const response = await api.delete(
    `/wishlist/items/${productId}`
  );

  return response.data;
};
