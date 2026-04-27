import { api, request, ApiError } from '@/lib/api-client';

export const useApi = () => ({
  api,
  request,
  ApiError,
});
