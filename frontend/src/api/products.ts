
import api from "./axios";

// Structure of one sneaker size
export interface ProductVariant {
  id: number;
  size: string;
  stock: number;
  price: string;
}

// Structure of one sneaker product
export interface Product {
  id: number;
  name: string;
  slug: string;
  colorway: string;
  base_price: string;
  in_stock: boolean;

  brand: {
    id: number;
    name: string;
    slug: string;
  };

  images: {
    id: number;
    url: string;
    alt_text: string;
  }[];

  variants: ProductVariant[];
}

// Structure of the API response

interface ProductsResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}


// Fetch products from FastAPI

 // Fetch products from FastAPI based on page number




export const getProducts = async (
  page: number = 1,
  search: string = "",
  brand: string = "all",
  sort: string = "newest",
    minPrice?: number,
   maxPrice?: number,
   audience?: string
): Promise<ProductsResponse> => {



  const response = await api.get<ProductsResponse>(
    "/products",
    {
      params: {
        page: page,
        limit: 12,

        // Send search text to FastAPI
        search: search || undefined,

        // Send selected brand to FastAPI
        brand: brand === "all" ? undefined : brand,
         sort: sort === "newest" ? undefined : sort,
         min_price: minPrice,
         max_price: maxPrice,
         audience: audience || undefined,
      },
    }
  );

  return response.data;
};


export const getProductById = async (
  productId: number
): Promise<Product> => {
  const response = await api.get<Product>(
    `/products/${productId}`
  );

  return response.data;
};

 
export const getAllProducts = async (): Promise<Product[]> => {
  // First page se products aur total pages pata karo
  const firstPage = await getProducts(1);

  // Pehle page ke products store karo
  const allProducts = [...firstPage.items];

  // Baaki pages ke products fetch karo
  for (let page = 2; page <= firstPage.pages; page++) {
    const response = await getProducts(page);

    // Har page ke products same array mein add karo
    allProducts.push(...response.items);
  }

  // Complete product list return karo
  return allProducts;
};
