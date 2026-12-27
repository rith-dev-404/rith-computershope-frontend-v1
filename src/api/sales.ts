import { http } from '@/lib/http';
import type { PageRequest, PageResponse, Sale, SaleDetail, SalePayload } from '@/types';

export function listSales(params: PageRequest): Promise<PageResponse<Sale>> {
  return http<PageResponse<Sale>>('/sales', {
    query: { _page: params.page, _limit: params.limit },
  });
}

export function getSale(id: number): Promise<Sale> {
  return http<Sale>(`/sales/${id}`);
}

export function listSaleDetailsBySale(saleId: number): Promise<SaleDetail[]> {
  return http<SaleDetail[]>(`/sales/${saleId}/details`);
}

export function createSale(payload: SalePayload): Promise<Sale> {
  return http<Sale>('/sales', { method: 'POST', body: payload });
}

export function updateSale(id: number, payload: SalePayload): Promise<Sale> {
  return http<Sale>(`/sales/${id}`, { method: 'PUT', body: payload });
}

export function deleteSale(id: number): Promise<string> {
  return http<string>(`/sales/${id}`, { method: 'DELETE' });
}
