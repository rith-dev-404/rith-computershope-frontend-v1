/**
 * Shared types that mirror the Spring Boot DTOs and entities.
 * Keep this file in sync with:
 *   com.rith.java.developer.rith_computershope.dto.*
 *   com.rith.java.developer.rith_computershope.entity.*
 */

export interface Brand {
  id: number;
  name: string;
}

/** ModelDTO returned by GET /models, GET /brands/{id}/models and POST /models. */
export interface ModelSummary {
  id?: number;
  brandId: number | null;
  brandName?: string | null;
  name: string;
}

/** Model entity as nested inside a Product response. */
export interface ModelRef {
  id?: number;
  name: string;
  brand?: Brand | null;
}

export interface Color {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  availableUnit: number | null;
  imagePath: string | null;
  saleUnitPrice: number | string | null;
  color?: Color | null;
  model?: ModelRef | null;
}

export interface ProductImport {
  id: number;
  dateImport: string | null;
  importUnit: number | null;
  pricePerUnit: number | string | null;
  product?: Product | null;
}

/** Body accepted by POST/PUT /products (ProductDTO). */
export interface ProductPayload {
  name: string;
  availableUnit: number;
  imagePath: string | null;
  saleUnitPrice: number;
  colorId: number | null;
  modelId: number | null;
}

/** Body accepted by POST/PUT /product-imports (ProductImportDTO). */
export interface ProductImportPayload {
  dateImport: string;
  importUnit: number;
  pricePerUnit: number;
  productId: number | null;
}

/** Body accepted by POST /models (ModelDTO). */
export interface ModelPayload {
  brandId: number | null;
  name: string;
}

/** The pagination block produced by PageDTO/PaginationDTO. */
export interface Pagination {
  pageSize: number;
  /** 1-based page number. */
  pageNumber: number;
  totalPages: number;
  totalElements: number;
  numberOfElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

/** Envelope returned by every list endpoint. */
export interface PageResponse<T> {
  list: T[];
  pagination: Pagination;
}

export interface PageRequest {
  page: number;
  limit: number;
}
