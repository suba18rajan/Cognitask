import { Injectable, signal } from '@angular/core';
import { Session } from '../models/auth.model';

const STORAGE_KEY = 'cognitask.session';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private memory: Session | null = null;
  private readonly state = signal<Session | null>(null);

  readonly session = this.state.asReadonly();

  constructor() {
    this.state.set(this.read());
    // Keeps tabs in step: the API rotates refresh tokens, so every tab needs the newest one.
    window.addEventListener('storage', (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) {
        return;
      }
      const previousUser = this.state()?.user.userId;
      const next = this.read();
      this.state.set(next);
      // Signed in, out or switched in another tab: reload so the guards run for the new state.
      if (previousUser !== next?.user.userId) {
        window.location.reload();
      }
    });
  }

  read(): Session | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return this.memory;
    }
  }

  save(session: Session): void {
    this.memory = session;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Storage is unavailable; the in-memory copy lasts until the page reloads.
    }
    this.state.set(session);
  }

  clear(): void {
    this.memory = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing was persisted.
    }
    this.state.set(null);
  }
}
