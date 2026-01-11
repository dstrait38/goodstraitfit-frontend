import api from './api';

export interface CreateProgramRequest {
  name: string;
  isActive?: boolean;
}

export async function createProgram(data: CreateProgramRequest) {
  return api.post('/api/programs', data);
}
