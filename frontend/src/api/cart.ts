
import api from "./axios";

// ------------------------------------
// ADD TO CART TYPES
// ------------------------------------

// Backend ko bhejne wala data
interface AddToCartPayload {
  variant_id: number;
  quantity: number;
}

// ------------------------------------
// CART TYPES
// ------------------------------------

// Structure of one item stored in cart
export interface CartItem {
  item_id: number;
  variant_id: number;
  quantity: number;
}

// Structure of GET /cart response
export interface CartResponse {
  items: CartItem[];
  total_items: number;
}

// ------------------------------------
// ADD TO CART
// ------------------------------------

export const addToCart = async (
  variantId: number,
  quantity: number = 1
) => {
  const response = await api.post(
    "/cart/items",
    {
      variant_id: variantId,
      quantity: quantity,
    } as AddToCartPayload
  );

  return response.data;
};

// ------------------------------------
// GET CART COUNT
// ------------------------------------

// Navbar ke liye total cart count
export const getCartCount = async (): Promise<number> => {
  const response = await api.get<CartResponse>("/cart");

  return response.data.total_items;
};

// ------------------------------------
// GET COMPLETE CART
// ------------------------------------

// Cart page ke liye all items
export const getCart = async (): Promise<CartResponse> => {
  const response = await api.get<CartResponse>("/cart");

  return response.data;
};

// ------------------------------------
// UPDATE CART QUANTITY
// ------------------------------------

export const updateCartItem = async (
  itemId: number,
  quantity: number
) => {
  const response = await api.patch(
    `/cart/items/${itemId}`,
    { quantity }
  );

  return response.data;
};

// ------------------------------------
// REMOVE CART ITEM
// ------------------------------------

export const removeCartItem = async (itemId: number) => {
  const response = await api.delete(
    `/cart/items/${itemId}`
  );

  return response.data;
};
