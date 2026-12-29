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

/** ProductImportHistory entity (list) / ProductImportDTO (single record). */
export interface ProductImport {
  id: number;
  dateImport: string | null;
  importUnit: number | null;
  pricePerUnit: number | string | null;
  product?: Product | null;
  productId?: number | null;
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

/** Sale entity as nested inside a SaleDetail response. */
export interface Sale {
  id: number;
  soldDate: string | null;
}

/** Body accepted by POST/PUT /sales (SaleDTO). */
export interface SalePayload {
  soldDate: string;
}

/**
 * SaleDetail returned by the API.
 * GET /sale-details returns entities with nested `sale`/`product` objects,
 * while GET /sales/{id}/details and create/update return SaleDetailDTO with `saleId`/`productId`.
 */
export interface SaleDetail {
  id: number;
  sale?: Sale | null;
  product?: Product | null;
  saleId?: number | null;
  productId?: number | null;
  amount: number | string | null;
  unit: number | null;
}

/** Body accepted by POST/PUT /sale-details (SaleDetailDTO). */
export interface SaleDetailPayload {
  saleId: number | null;
  productId: number | null;
  amount: number;
  unit: number;
}

/**
 * Report returned by the API.
 * GET /reports returns entities with a nested `sale` object,
 * while single-record/create/update return ReportDTO with `saleId`.
 */
export interface Report {
  id: number;
  reportDate: string | null;
  sale?: Sale | null;
  saleId?: number | null;
  totalAmount: number | string | null;
  totalUnit: number | null;
  note: string | null;
}

/** Body accepted by POST/PUT /reports (ReportDTO). */
export interface ReportPayload {
  reportDate: string;
  saleId: number | null;
  totalAmount: number;
  totalUnit: number;
  note: string | null;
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

export type Role = 'ADMIN' | 'STAFF' | 'SALER';

/** Body accepted by POST /auth/login. */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Response returned by POST /auth/login. */
export interface LoginResponse {
  token: string;
  tokenType: string;
  username: string;
  role: Role;
  /** Token lifetime in milliseconds. */
  expiresIn: number;
}

/** Response returned by GET /auth/me and /users endpoints. Never contains the password. */
export interface UserDTO {
  id: number;
  username: string;
  role: Role;
  enabled: boolean;
}

/** Body accepted by POST /users (ADMIN only). */
export interface UserCreatePayload {
  username: string;
  password: string;
  role: Role;
}

/** Body accepted by PUT /users/{id} (ADMIN only). */
export interface UserUpdatePayload {
  password?: string;
  role?: Role;
  enabled?: boolean;
}

/** Minimal signed-in user kept in the UI session. */
export interface AuthUser {
  id?: number;
  username: string;
  role: Role;
}
