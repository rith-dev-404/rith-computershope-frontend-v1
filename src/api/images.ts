import { http } from '@/lib/http';

export interface UploadedImage {
  id: number;
  path: string;
  fileName: string;
}

/** Uploads an image file and returns the backend path to store on a product. */
export function uploadImage(file: File): Promise<UploadedImage> {
  const body = new FormData();
  body.append('file', file);
  return http<UploadedImage>('/images', { method: 'POST', body });
}
