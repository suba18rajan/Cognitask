import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { concatMap, finalize, Observable, of } from 'rxjs';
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
import { applyServerErrors, fieldError, notBlank } from '../../../core/utils/form.util';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-task-form',
  imports: [ReactiveFormsModule, AlertComponent, ModalComponent],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.css',
})
export class TaskFormComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly notifications = inject(NotificationService);

  /** null creates a new task. */
  readonly task = input<TaskItem | null>(null);
  readonly projects = input.required<Project[]>();
  readonly projectId = input<string | null>(null);
  /** Emits true if anything changed on the server. */
  readonly closed = output<boolean>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    projectId: ['', Validators.required],
    title: ['', [Validators.required, notBlank, Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(2000)]],
    priority: [TaskPriority.Medium as TaskPriority],
    status: [TaskStatus.Pending as TaskStatus],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fieldError = fieldError;
  protected readonly priorities = PRIORITY_OPTIONS;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly statuses = STATUS_OPTIONS;
  protected readonly statusLabels = STATUS_LABELS;
  private partiallySaved = false;

  ngOnInit(): void {
    const task = this.task();
    this.form.patchValue({
      projectId: task?.projectId ?? this.projectId() ?? this.projects()[0]?.id ?? '',
      title: task?.title ?? '',
      description: task?.description ?? '',
      priority: task?.priority ?? TaskPriority.Medium,
      status: task?.status ?? TaskStatus.Pending,
    });
  }

  close(): void {
    this.closed.emit(this.partiallySaved);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const task = this.task();

    (task ? this.update(task) : this.create())
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.notifications.success(task ? 'Task updated.' : 'Task created.');
          this.closed.emit(true);
        },
        error: (error: ApiError) => {
          this.error.set(error.message);
          applyServerErrors(this.form, error);
        },
      });
  }

  private create(): Observable<TaskItem> {
    const { projectId, title, description, priority } = this.form.getRawValue();
    return this.taskService.create(projectId, { title, description, priority });
  }

  /** PUT only accepts title and description; priority and status have their own endpoints. */
  private update(task: TaskItem): Observable<TaskItem> {
    const { title, description, priority, status } = this.form.getRawValue();
    return this.taskService.update(task.id, { title, description }).pipe(
      concatMap((saved) => {
        this.partiallySaved = true;
        return priority === saved.priority
          ? of(saved)
          : this.taskService.updatePriority(task.id, priority);
      }),
      concatMap((saved) =>
        status === saved.status ? of(saved) : this.taskService.updateStatus(task.id, status),
      ),
    );
  }
}
