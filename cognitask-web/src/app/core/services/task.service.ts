import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/paged-result.model';
import {
  CreateTaskRequest,
  TaskItem,
  TaskPriority,
  TaskStatus,
  UpdateTaskPriorityRequest,
  UpdateTaskRequest,
  UpdateTaskStatusRequest,
} from '../models/task.model';
import { fetchAllPages, MAX_PAGE_SIZE } from '../utils/paging.util';
import { DataVersionService } from './data-version.service';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly dataVersion = inject(DataVersionService);
  private readonly api = environment.apiUrl;

  getPageByProject(
    projectId: string,
    pageNumber: number,
    pageSize: number,
  ): Observable<PagedResult<TaskItem>> {
    const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);
    return this.http.get<PagedResult<TaskItem>>(`${this.api}/projects/${projectId}/tasks`, {
      params,
    });
  }

  getAllByProject(projectId: string): Observable<TaskItem[]> {
    return fetchAllPages((pageNumber) =>
      this.getPageByProject(projectId, pageNumber, MAX_PAGE_SIZE),
    );
  }

  getById(id: string): Observable<TaskItem> {
    return this.http.get<TaskItem>(`${this.api}/tasks/${id}`);
  }

  create(projectId: string, request: CreateTaskRequest): Observable<TaskItem> {
    return this.http
      .post<TaskItem>(`${this.api}/projects/${projectId}/tasks`, request)
      .pipe(tap(() => this.dataVersion.bump()));
  }

  update(id: string, request: UpdateTaskRequest): Observable<TaskItem> {
    return this.http
      .put<TaskItem>(`${this.api}/tasks/${id}`, request)
      .pipe(tap(() => this.dataVersion.bump()));
  }

  updateStatus(id: string, status: TaskStatus): Observable<TaskItem> {
    const body: UpdateTaskStatusRequest = { status };
    return this.http
      .patch<TaskItem>(`${this.api}/tasks/${id}/status`, body)
      .pipe(tap(() => this.dataVersion.bump()));
  }

  updatePriority(id: string, priority: TaskPriority): Observable<TaskItem> {
    const body: UpdateTaskPriorityRequest = { priority };
    return this.http
      .patch<TaskItem>(`${this.api}/tasks/${id}/priority`, body)
      .pipe(tap(() => this.dataVersion.bump()));
  }

  delete(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.api}/tasks/${id}`)
      .pipe(tap(() => this.dataVersion.bump()));
  }
}
