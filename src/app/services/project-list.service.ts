import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApiResult,
  ProjectListCreateRequest,
  ProjectListDeleteRequest,
  ProjectListDto,
  ProjectListFilter,
  ProjectListUpdateRequest
} from '../models/project-list.model';

@Injectable({
  providedIn: 'root'
})
export class ProjectListService {
  private readonly apiBaseUrl = 'http://localhost:5249/api/ProjectList';

  constructor(private readonly http: HttpClient) {}

  getList(filter: ProjectListFilter): Observable<ApiResult<ProjectListDto[]>> {
    return this.http.post<ApiResult<ProjectListDto[]>>(`${this.apiBaseUrl}/get-list`, filter);
  }

  create(request: ProjectListCreateRequest): Observable<ApiResult<number>> {
    return this.http.post<ApiResult<number>>(`${this.apiBaseUrl}/create`, request);
  }

  update(request: ProjectListUpdateRequest): Observable<ApiResult<boolean>> {
    return this.http.post<ApiResult<boolean>>(`${this.apiBaseUrl}/update`, request);
  }

  deleteProjects(request: ProjectListDeleteRequest): Observable<ApiResult<boolean>> {
    return this.http.post<ApiResult<boolean>>(`${this.apiBaseUrl}/delete`, request);
  }
}
