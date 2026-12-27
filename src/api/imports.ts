import { http } from '@/lib/http';
import type {
  PageRequest,
  PageResponse,
  ProductImport,
  ProductImportPayload,
} from '@/types';

export interface ProductImportListParams extends PageRequest {
  productId?: number;
}

export function listProductImports(
  params: ProductImportListParams,
): Promise<PageResponse<ProductImport>> {
  return http<PageResponse<ProductImport>>('/product-imports', {
    query: { _page: params.page, _limit: params.limit, productId: params.productId },
  });
}

export function createProductImport(payload: ProductImportPayload): Promise<ProductImportPayload> {
  return http<ProductImportPayload>('/product-imports', { method: 'POST', body: payload });
}

export function updateProductImport(
  id: number,
  payload: ProductImportPayload,
): Promise<ProductImportPayload> {
  return http<ProductImportPayload>(`/product-imports/${id}`, { method: 'PUT', body: payload });
}

export function deleteProductImport(id: number): Promise<string> {
  return http<string>(`/product-imports/${id}`, { method: 'DELETE' });
}
