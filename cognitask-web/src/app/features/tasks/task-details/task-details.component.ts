import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiError } from '../../../core/models/api-error.model';
import { PRIORITY_LABELS, STATUS_LABELS, TaskItem } from '../../../core/models/task.model';
import { TaskService } from '../../../core/services/task.service';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { UtcDatePipe } from '../../../shared/pipes/utc-date.pipe';

@Component({
  selector: 'app-task-details',
  imports: [DatePipe, UtcDatePipe, AlertComponent, ModalComponent, SpinnerComponent],
  templateUrl: './task-details.component.html',
  styleUrl: './task-details.component.css',
})
export class TaskDetailsComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly destroyRef = inject(DestroyRef);

  readonly taskId = input.required<string>();
  readonly closed = output<void>();

  protected readonly task = signal<TaskItem | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorityLabels = PRIORITY_LABELS;

  ngOnInit(): void {
    this.taskService
      .getById(this.taskId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (task) => this.task.set(task),
        error: (error: ApiError) => this.error.set(error.message),
      });
  }
}
