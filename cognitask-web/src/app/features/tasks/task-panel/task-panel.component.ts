import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  catchError,
  combineLatest,
  EMPTY,
  finalize,
  map,
  Observable,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { ApiError } from '../../../core/models/api-error.model';
import { Project } from '../../../core/models/project.model';
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../../../core/models/task.model';
import { NotificationService } from '../../../core/services/notification.service';
import { TaskService } from '../../../core/services/task.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { TaskDetailsComponent } from '../task-details/task-details.component';
import { TaskFormComponent } from '../task-form/task-form.component';
import { PriorityChange, StatusChange, TaskTableComponent } from '../task-table/task-table.component';

const PAGE_SIZE = 10;

/**
 * Task list with search, filters and CRUD. The API cannot search or filter, so all tasks in
 * scope are loaded and then filtered and paged in the browser.
 */
@Component({
  selector: 'app-task-panel',
  imports: [
    ReactiveFormsModule,
    AlertComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    PaginationComponent,
    SpinnerComponent,
    TaskDetailsComponent,
    TaskFormComponent,
    TaskTableComponent,
  ],
  templateUrl: './task-panel.component.html',
  styleUrl: './task-panel.component.css',
})
export class TaskPanelComponent {
  private readonly taskService = inject(TaskService);
  private readonly workspaceService = inject(WorkspaceService);
  private readonly notifications = inject(NotificationService);

  /** null shows tasks from every project. */
  readonly projectId = input<string | null>(null);
  readonly projects = input.required<Project[]>();

  protected readonly filters = inject(FormBuilder).group({
    search: [''],
    status: [null as TaskStatus | null],
    priority: [null as TaskPriority | null],
  });
  private readonly filterValue = toSignal(
    this.filters.valueChanges.pipe(tap(() => this.page.set(1))),
    { initialValue: this.filters.value },
  );

  protected readonly tasks = signal<TaskItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly busyIds = signal<ReadonlySet<string>>(new Set<string>());
  /** undefined: form closed. null: creating. */
  protected readonly editing = signal<TaskItem | null | undefined>(undefined);
  protected readonly viewingId = signal<string | null>(null);
  protected readonly deleting = signal<TaskItem | null>(null);
  protected readonly deleteBusy = signal(false);

  protected readonly statuses = STATUS_OPTIONS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorities = PRIORITY_OPTIONS;
  protected readonly priorityLabels = PRIORITY_LABELS;

  protected readonly filtered = computed(() => {
    const { search, status, priority } = this.filterValue();
    const term = (search ?? '').trim().toLowerCase();
    return this.tasks().filter(
      (task) =>
        (!term || `${task.title} ${task.description ?? ''}`.toLowerCase().includes(term)) &&
        (status == null || task.status === status) &&
        (priority == null || task.priority === priority),
    );
  });
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)),
  );
  protected readonly currentPage = computed(() => Math.min(this.page(), this.totalPages()));
  protected readonly visible = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });
  protected readonly projectNames = computed(() =>
    this.projectId() ? null : new Map(this.projects().map((p) => [p.id, p.name])),
  );

  private readonly reload$ = new Subject<void>();

  constructor() {
    combineLatest([toObservable(this.projectId), this.reload$.pipe(startWith(undefined))])
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(([projectId]) =>
          this.fetch(projectId).pipe(
            tap(() => this.loading.set(false)),
            catchError((error: ApiError) => {
              this.loading.set(false);
              this.tasks.set([]);
              this.error.set(error.message);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((tasks) => this.tasks.set(tasks));
  }

  reload(): void {
    this.reload$.next();
  }

  clearFilters(): void {
    this.filters.reset();
  }

  onFormClosed(changed: boolean): void {
    this.editing.set(undefined);
    if (changed) {
      this.reload();
    }
  }

  changeStatus({ task, status, control }: StatusChange): void {
    this.save(task, this.taskService.updateStatus(task.id, status), 'Status updated.', () => {
      control.value = String(task.status);
    });
  }

  changePriority({ task, priority, control }: PriorityChange): void {
    this.save(task, this.taskService.updatePriority(task.id, priority), 'Priority updated.', () => {
      control.value = String(task.priority);
    });
  }

  confirmDelete(): void {
    const task = this.deleting();
    if (!task) {
      return;
    }
    this.deleteBusy.set(true);
    this.taskService
      .delete(task.id)
      .pipe(finalize(() => this.deleteBusy.set(false)))
      .subscribe({
        next: () => {
          this.deleting.set(null);
          this.tasks.update((tasks) => tasks.filter((item) => item.id !== task.id));
          this.notifications.success('Task deleted.');
        },
        error: (error: ApiError) => {
          this.deleting.set(null);
          this.notifications.error(error.message);
        },
      });
  }

  private fetch(projectId: string | null): Observable<TaskItem[]> {
    return projectId
      ? this.taskService.getAllByProject(projectId)
      : this.workspaceService.load().pipe(map((workspace) => workspace.tasks));
  }

  private save(
    task: TaskItem,
    request$: Observable<TaskItem>,
    message: string,
    revert: () => void,
  ): void {
    this.setBusy(task.id, true);
    request$.pipe(finalize(() => this.setBusy(task.id, false))).subscribe({
      next: (saved) => {
        this.tasks.update((tasks) => tasks.map((item) => (item.id === saved.id ? saved : item)));
        this.notifications.success(message);
      },
      error: (error: ApiError) => {
        revert();
        this.notifications.error(error.message);
      },
    });
  }

  private setBusy(id: string, busy: boolean): void {
    this.busyIds.update((current) => {
      const next = new Set(current);
      if (busy) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }
}
