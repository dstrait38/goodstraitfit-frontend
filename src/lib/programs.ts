import api from './api';
import type { ProgramDetailResponse } from './programBuilder';

export async function getActiveProgram() {
  return api.get<ProgramDetailResponse>('/api/programs/active');
}
