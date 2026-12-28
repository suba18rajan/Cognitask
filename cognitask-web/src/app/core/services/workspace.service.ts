import { inject, Injectable } from '@angular/core';
import { catchError, from, map, mergeMap, Observable, shareReplay, switchMap, throwError, toArray } from 'rxjs';
import { Project } from '../models/project.model';
import { TaskItem } from '../models/task.model';
import { AuthService } from './auth.service';
import { DataVersionService } from './data-version.service';
import { ProjectService } from './project.service';
import { TaskService } from './task.service';

export interface Workspace {
  projects: Project[];
  tasks: TaskItem[];
}

const CACHE_MS = 60_000;
const CONCURRENT_PROJECTS = 3;

/**
 * The API has no statistics or "all tasks" endpoint, so this reads every project and then each
 * project's tasks. The short cache protects the API's limit of 100 requests per minute.
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly auth = inject(AuthService);
  private readonly dataVersion = inject(DataVersionService);
  private readonly projectService = inject(ProjectService);
  private readonly taskService = inject(TaskService);
  private cache: { key: string; createdAt: number; data$: Observable<Workspace> } | null = null;

  load(force = false): Observable<Workspace> {
    const key = `${this.auth.user()?.userId}:${this.dataVersion.current}`;
    const fresh = this.cache?.key === key && Date.now() - this.cache.createdAt < CACHE_MS;
    if (!force && fresh && this.cache) {
      return this.cache.data$;
    }

    const data$ = this.projectService.getAll().pipe(
      switchMap((projects) =>
        from(projects).pipe(
          mergeMap((project) => this.taskService.getAllByProject(project.id), CONCURRENT_PROJECTS),
          toArray(),
          map((lists) => ({
            projects,
            tasks: lists.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          })),
        ),
      ),
      catchError((error: unknown) => {
        this.cache = null;
        return throwError(() => error);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.cache = { key, createdAt: Date.now(), data$ };
    return data$;
  }
}
