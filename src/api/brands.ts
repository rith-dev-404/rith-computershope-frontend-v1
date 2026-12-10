import { http } from '@/lib/http';
import type { Brand, PageRequest, PageResponse } from '@/types';

export interface BrandListParams extends PageRequest {
  name?: string;
  id?: number;
}

export function listBrands(params: BrandListParams): Promise<PageResponse<Brand>> {
  return http<PageResponse<Brand>>('/brands', {
    query: {
      _page: params.page,
      _limit: params.limit,
      name: params.name,
      id: params.id,
    },
  });
}

export function createBrand(payload: { name: string }): Promise<Brand> {
  return http<Brand>('/brands', { method: 'POST', body: payload });
}

export function updateBrand(id: number, payload: { name: string }): Promise<Brand> {
  return http<Brand>(`/brands/${id}`, { method: 'PUT', body: payload });
}

export function deleteBrand(id: number): Promise<string> {
  return http<string>(`/brands/${id}`, { method: 'DELETE' });
}
