import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { ApiError } from '../../../core/models/api-error.model';
import { PagedResult } from '../../../core/models/paged-result.model';
import { Project } from '../../../core/models/project.model';
import { NotificationService } from '../../../core/services/notification.service';
import { ProjectService } from '../../../core/services/project.service';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { UtcDatePipe } from '../../../shared/pipes/utc-date.pipe';
import { ProjectFormComponent } from '../project-form/project-form.component';

const PAGE_SIZE = 9;

@Component({
  selector: 'app-project-list',
  imports: [
    DatePipe,
    RouterLink,
    UtcDatePipe,
    AlertComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    PaginationComponent,
    SpinnerComponent,
    ProjectFormComponent,
  ],
  templateUrl: './project-list.component.html',
  styleUrl: './project-list.component.css',
})
export class ProjectListComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly load$ = new Subject<number>();

  protected readonly page = signal(1);
  protected readonly result = signal<PagedResult<Project> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  /** undefined: form closed. null: creating. */
  protected readonly editing = signal<Project | null | undefined>(undefined);
  protected readonly deleting = signal<Project | null>(null);
  protected readonly deleteBusy = signal(false);

  ngOnInit(): void {
    this.load$
      .pipe(
        tap((page) => {
          this.page.set(page);
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((page) =>
          this.projectService.getPage(page, PAGE_SIZE).pipe(
            tap(() => this.loading.set(false)),
            catchError((error: ApiError) => {
              this.loading.set(false);
              this.result.set(null);
              this.error.set(error.message);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => this.result.set(result));
    this.load(1);
  }

  load(page: number): void {
    this.load$.next(page);
  }

  onSaved(): void {
    const wasCreating = this.editing() === null;
    this.editing.set(undefined);
    // The API lists newest first, so a new project is on page 1.
    this.load(wasCreating ? 1 : this.page());
  }

  confirmDelete(): void {
    const project = this.deleting();
    if (!project) {
      return;
    }
    this.deleteBusy.set(true);
    this.projectService
      .delete(project.id)
      .pipe(finalize(() => this.deleteBusy.set(false)))
      .subscribe({
        next: () => {
          this.deleting.set(null);
          this.notifications.success('Project deleted.');
          const wasLastOnPage = this.result()?.items.length === 1;
          this.load(wasLastOnPage ? Math.max(1, this.page() - 1) : this.page());
        },
        error: (error: ApiError) => {
          this.deleting.set(null);
          this.notifications.error(error.message);
        },
      });
  }
}
