import { http } from '@/lib/http';
import type { PageRequest, PageResponse, UserCreatePayload, UserDTO, UserUpdatePayload } from '@/types';

export function listUsers(params: PageRequest): Promise<PageResponse<UserDTO>> {
  return http<PageResponse<UserDTO>>('/users', {
    query: { _page: params.page, _limit: params.limit },
  });
}

export function createUser(payload: UserCreatePayload): Promise<UserDTO> {
  return http<UserDTO>('/users', { method: 'POST', body: payload });
}

export function updateUser(id: number, payload: UserUpdatePayload): Promise<UserDTO> {
  return http<UserDTO>(`/users/${id}`, { method: 'PUT', body: payload });
}

export function deleteUser(id: number): Promise<string> {
  return http<string>(`/users/${id}`, { method: 'DELETE' });
}
