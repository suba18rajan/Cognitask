import { Injectable } from '@angular/core';

/** Bumped after every successful write so that cached aggregates are discarded. */
@Injectable({ providedIn: 'root' })
export class DataVersionService {
  private version = 0;

  get current(): number {
    return this.version;
  }

  bump(): void {
    this.version++;
  }
}
