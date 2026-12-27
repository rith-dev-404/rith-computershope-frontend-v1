import { http } from '@/lib/http';
import type { PageRequest, PageResponse, SaleDetail, SaleDetailPayload } from '@/types';

export interface SaleDetailListParams extends PageRequest {
  saleId?: number;
  productId?: number;
}

export function listSaleDetails(
  params: SaleDetailListParams,
): Promise<PageResponse<SaleDetail>> {
  return http<PageResponse<SaleDetail>>('/sale-details', {
    query: {
      _page: params.page,
      _limit: params.limit,
      saleId: params.saleId,
      productId: params.productId,
    },
  });
}

export function getSaleDetail(id: number): Promise<SaleDetail> {
  return http<SaleDetail>(`/sale-details/${id}`);
}

export function createSaleDetail(payload: SaleDetailPayload): Promise<SaleDetail> {
  return http<SaleDetail>('/sale-details', { method: 'POST', body: payload });
}

export function updateSaleDetail(
  id: number,
  payload: SaleDetailPayload,
): Promise<SaleDetail> {
  return http<SaleDetail>(`/sale-details/${id}`, { method: 'PUT', body: payload });
}

export function deleteSaleDetail(id: number): Promise<string> {
  return http<string>(`/sale-details/${id}`, { method: 'DELETE' });
}
