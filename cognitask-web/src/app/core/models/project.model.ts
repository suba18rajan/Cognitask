export interface Project {
  id: string;
  name: string;
  description: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

/** Same shape for CreateProjectRequest and UpdateProjectRequest. */
export interface SaveProjectRequest {
  name: string;
  description: string;
}
