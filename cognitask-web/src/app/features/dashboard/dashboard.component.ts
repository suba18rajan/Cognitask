import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, Subject, switchMap, tap } from 'rxjs';
import { ApiError } from '../../core/models/api-error.model';
import { STATUS_LABELS, TaskStatus } from '../../core/models/task.model';
import { AuthService } from '../../core/services/auth.service';
import { Workspace, WorkspaceService } from '../../core/services/workspace.service';
import { AlertComponent } from '../../shared/components/alert/alert.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { UtcDatePipe } from '../../shared/pipes/utc-date.pipe';

@Component({
  selector: 'app-dashboard',
  imports: [
    DatePipe,
    RouterLink,
    UtcDatePipe,
    AlertComponent,
    EmptyStateComponent,
    SpinnerComponent,
    StatCardComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly workspaceService = inject(WorkspaceService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<boolean>();

  protected readonly user = inject(AuthService).user;
  protected readonly data = signal<Workspace | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly statusLabels = STATUS_LABELS;

  protected readonly stats = computed(() => {
    const tasks = this.data()?.tasks ?? [];
    const count = (status: TaskStatus) => tasks.filter((task) => task.status === status).length;
    const completed = count(TaskStatus.Completed);
    return {
      projects: this.data()?.projects.length ?? 0,
      tasks: tasks.length,
      pending: count(TaskStatus.Pending),
      inProgress: count(TaskStatus.InProgress),
      completed,
      percent: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    };
  });
  protected readonly recentProjects = computed(() => this.data()?.projects.slice(0, 5) ?? []);
  protected readonly recentTasks = computed(() => this.data()?.tasks.slice(0, 5) ?? []);

  ngOnInit(): void {
    this.reload$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((force) =>
          this.workspaceService.load(force).pipe(
            tap(() => this.loading.set(false)),
            catchError((error: ApiError) => {
              this.loading.set(false);
              this.error.set(error.message);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => this.data.set(data));
    this.load();
  }

  load(force = false): void {
    this.reload$.next(force);
  }
}
