/** The API serialises both enums as numbers. */
export enum TaskStatus {
  Pending = 1,
  InProgress = 2,
  Completed = 3,
}

export enum TaskPriority {
  Low = 1,
  Medium = 2,
  High = 3,
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description: string;
  priority: TaskPriority;
}

export interface UpdateTaskRequest {
  title: string;
  description: string;
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

export interface UpdateTaskPriorityRequest {
  priority: TaskPriority;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.Pending]: 'Pending',
  [TaskStatus.InProgress]: 'In progress',
  [TaskStatus.Completed]: 'Completed',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  [TaskPriority.Low]: 'Low',
  [TaskPriority.Medium]: 'Medium',
  [TaskPriority.High]: 'High',
};

export const STATUS_OPTIONS = [TaskStatus.Pending, TaskStatus.InProgress, TaskStatus.Completed];
export const PRIORITY_OPTIONS = [TaskPriority.Low, TaskPriority.Medium, TaskPriority.High];
