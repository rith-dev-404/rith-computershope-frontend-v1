import { http } from '@/lib/http';
import type { LoginRequest, LoginResponse, UserDTO } from '@/types';

export function loginRequest(payload: LoginRequest): Promise<LoginResponse> {
  return http<LoginResponse>('/auth/login', { method: 'POST', body: payload });
}

export function registerRequest(payload: LoginRequest): Promise<UserDTO> {
  return http<UserDTO>('/auth/register', { method: 'POST', body: payload });
}

export function fetchCurrentUser(): Promise<UserDTO> {
  return http<UserDTO>('/auth/me');
}
