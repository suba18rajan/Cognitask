import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/paged-result.model';
import { Project, SaveProjectRequest } from '../models/project.model';
import { fetchAllPages, MAX_PAGE_SIZE } from '../utils/paging.util';
import { DataVersionService } from './data-version.service';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly http = inject(HttpClient);
  private readonly dataVersion = inject(DataVersionService);
  private readonly url = `${environment.apiUrl}/projects`;

  getPage(pageNumber: number, pageSize: number): Observable<PagedResult<Project>> {
    const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);
    return this.http.get<PagedResult<Project>>(this.url, { params });
  }

  getAll(): Observable<Project[]> {
    return fetchAllPages((pageNumber) => this.getPage(pageNumber, MAX_PAGE_SIZE));
  }

  getById(id: string): Observable<Project> {
    return this.http.get<Project>(`${this.url}/${id}`);
  }

  create(request: SaveProjectRequest): Observable<Project> {
    return this.http.post<Project>(this.url, request).pipe(tap(() => this.dataVersion.bump()));
  }

  update(id: string, request: SaveProjectRequest): Observable<Project> {
    return this.http
      .put<Project>(`${this.url}/${id}`, request)
      .pipe(tap(() => this.dataVersion.bump()));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.dataVersion.bump()));
  }
}
