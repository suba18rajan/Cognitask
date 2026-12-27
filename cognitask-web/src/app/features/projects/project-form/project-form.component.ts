import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/models/api-error.model';
import { Project } from '../../../core/models/project.model';
import { NotificationService } from '../../../core/services/notification.service';
import { ProjectService } from '../../../core/services/project.service';
import { applyServerErrors, fieldError, notBlank } from '../../../core/utils/form.util';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-project-form',
  imports: [ReactiveFormsModule, AlertComponent, ModalComponent],
  templateUrl: './project-form.component.html',
  styleUrl: './project-form.component.css',
})
export class ProjectFormComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);

  /** null creates a new project. */
  readonly project = input<Project | null>(null);
  readonly saved = output<Project>();
  readonly closed = output<void>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, notBlank, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(1000)]],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fieldError = fieldError;

  ngOnInit(): void {
    const project = this.project();
    if (project) {
      this.form.setValue({ name: project.name, description: project.description ?? '' });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const project = this.project();
    const request = this.form.getRawValue();
    const save$ = project
      ? this.projectService.update(project.id, request)
      : this.projectService.create(request);

    save$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (result) => {
        this.notifications.success(project ? 'Project updated.' : 'Project created.');
        this.saved.emit(result);
      },
      error: (error: ApiError) => {
        this.error.set(error.message);
        applyServerErrors(this.form, error);
      },
    });
  }
}
