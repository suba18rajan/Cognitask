import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../../../core/models/task.model';
import { UtcDatePipe } from '../../../shared/pipes/utc-date.pipe';

export interface StatusChange {
  task: TaskItem;
  status: TaskStatus;
  control: HTMLSelectElement;
}

export interface PriorityChange {
  task: TaskItem;
  priority: TaskPriority;
  control: HTMLSelectElement;
}

@Component({
  selector: 'app-task-table',
  imports: [DatePipe, UtcDatePipe],
  templateUrl: './task-table.component.html',
  styleUrl: './task-table.component.css',
})
export class TaskTableComponent {
  readonly tasks = input.required<TaskItem[]>();
  /** Project names by id; the column is hidden when null. */
  readonly projectNames = input<Map<string, string> | null>(null);
  readonly busyIds = input<ReadonlySet<string>>(new Set<string>());

  readonly view = output<TaskItem>();
  readonly edit = output<TaskItem>();
  readonly remove = output<TaskItem>();
  readonly statusChange = output<StatusChange>();
  readonly priorityChange = output<PriorityChange>();

  protected readonly statuses = STATUS_OPTIONS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorities = PRIORITY_OPTIONS;
  protected readonly priorityLabels = PRIORITY_LABELS;

  onStatus(task: TaskItem, event: Event): void {
    const control = event.target as HTMLSelectElement;
    this.statusChange.emit({ task, status: Number(control.value) as TaskStatus, control });
  }

  onPriority(task: TaskItem, event: Event): void {
    const control = event.target as HTMLSelectElement;
    this.priorityChange.emit({ task, priority: Number(control.value) as TaskPriority, control });
  }
}
