import { http } from '@/lib/http';
import type { Color, PageRequest, PageResponse } from '@/types';

export function listColors(params: PageRequest): Promise<PageResponse<Color>> {
  return http<PageResponse<Color>>('/colors', {
    query: { _page: params.page, _limit: params.limit },
  });
}

export function getColor(id: number): Promise<Color> {
  return http<Color>(`/colors/${id}`);
}

export function createColor(payload: { name: string }): Promise<Color> {
  return http<Color>('/colors', { method: 'POST', body: payload });
}

export function updateColor(id: number, payload: { name: string }): Promise<Color> {
  return http<Color>(`/colors/${id}`, { method: 'PUT', body: payload });
}

export function deleteColor(id: number): Promise<string> {
  return http<string>(`/colors/${id}`, { method: 'DELETE' });
}
