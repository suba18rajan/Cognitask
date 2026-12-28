import { DatePipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, switchMap, tap } from 'rxjs';
import { ApiError } from '../../../core/models/api-error.model';
import { Project } from '../../../core/models/project.model';
import { NotificationService } from '../../../core/services/notification.service';
import { ProjectService } from '../../../core/services/project.service';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { UtcDatePipe } from '../../../shared/pipes/utc-date.pipe';
import { TaskPanelComponent } from '../../tasks/task-panel/task-panel.component';
import { ProjectFormComponent } from '../project-form/project-form.component';

@Component({
  selector: 'app-project-detail',
  imports: [
    DatePipe,
    RouterLink,
    UtcDatePipe,
    AlertComponent,
    ConfirmDialogComponent,
    SpinnerComponent,
    TaskPanelComponent,
    ProjectFormComponent,
  ],
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.css',
})
export class ProjectDetailComponent {
  private readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  /** Bound from the :id route parameter. */
  readonly id = input.required<string>();

  protected readonly project = signal<Project | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal(false);
  protected readonly confirmingDelete = signal(false);
  protected readonly deleteBusy = signal(false);

  constructor() {
    toObservable(this.id)
      .pipe(
        tap(() => {
          this.project.set(null);
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((id) =>
          this.projectService.getById(id).pipe(
            tap(() => this.loading.set(false)),
            catchError((error: ApiError) => {
              this.loading.set(false);
              this.error.set(error.message);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((project) => this.project.set(project));
  }

  onSaved(project: Project): void {
    this.project.set(project);
    this.editing.set(false);
  }

  confirmDelete(): void {
    this.deleteBusy.set(true);
    this.projectService
      .delete(this.id())
      .pipe(finalize(() => this.deleteBusy.set(false)))
      .subscribe({
        next: () => {
          this.notifications.success('Project deleted.');
          void this.router.navigate(['/projects']);
        },
        error: (error: ApiError) => {
          this.confirmingDelete.set(false);
          this.notifications.error(error.message);
        },
      });
  }
}
