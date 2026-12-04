export interface ProjectListDto {
  id: number;
  projectCode: string;
  projectName: string;
  projectType: string;
}

export interface ProjectListFilter {
  keyword?: string | null;
  orderColumn?: string;
  orderColumnType?: 'ASC' | 'DESC';
}

export interface ProjectListCreateRequest {
  projectCode: string;
  projectName: string;
  projectType: string;
}

export interface ProjectListUpdateRequest extends ProjectListCreateRequest {
  id: number;
}

export interface ProjectListDeleteRequest {
  ids: number[];
}

export interface ApiResult<T> {
  isError: boolean;
  code: number;
  message: string;
  data: T;
  totalRecord: number;
}

export const PROJECT_TYPES = [
  { label: 'OLT', value: 'OLT' },
  { label: 'VN2', value: 'VN2' },
  { label: 'MANE', value: 'MANE' },
  { label: 'L2SW', value: 'L2SW' }
];
