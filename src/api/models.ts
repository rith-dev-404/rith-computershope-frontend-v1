import { http } from '@/lib/http';
import type { ModelPayload, ModelSummary } from '@/types';

/**
 * GET /brands/{id}/models is the only read endpoint for models in the current
 * API. It returns ModelDTO (brandId + name) — no id, and there is no
 * update/delete endpoint yet.
 */
export function listModelsByBrand(brandId: number): Promise<ModelSummary[]> {
  return http<ModelSummary[]>(`/brands/${brandId}/models`);
}

export function createModel(payload: ModelPayload): Promise<ModelSummary> {
  return http<ModelSummary>('/models', { method: 'POST', body: payload });
}
