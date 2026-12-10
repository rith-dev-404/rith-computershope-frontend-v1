import { http } from '@/lib/http';
import type { PageRequest, PageResponse, Product, ProductPayload } from '@/types';

export function listProducts(params: PageRequest): Promise<PageResponse<Product>> {
  return http<PageResponse<Product>>('/products', {
    query: { _page: params.page, _limit: params.limit },
  });
}

export function getProduct(id: number): Promise<Product> {
  return http<Product>(`/products/${id}`);
}

export function createProduct(payload: ProductPayload): Promise<ProductPayload> {
  return http<ProductPayload>('/products', { method: 'POST', body: payload });
}

export function updateProduct(id: number, payload: ProductPayload): Promise<ProductPayload> {
  return http<ProductPayload>(`/products/${id}`, { method: 'PUT', body: payload });
}

export function deleteProduct(id: number): Promise<string> {
  return http<string>(`/products/${id}`, { method: 'DELETE' });
}
