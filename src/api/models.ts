import { http } from '@/lib/http';
import type { ModelPayload, ModelSummary } from '@/types';

/** Lists every model with its id and brand — used by the product form. */
export function listModels(): Promise<ModelSummary[]> {
  return http<ModelSummary[]>('/models');
}

/** Lists the models of a single brand — used by the Models page. */
export function listModelsByBrand(brandId: number): Promise<ModelSummary[]> {
  return http<ModelSummary[]>(`/brands/${brandId}/models`);
}

export function createModel(payload: ModelPayload): Promise<ModelSummary> {
  return http<ModelSummary>('/models', { method: 'POST', body: payload });
}
