import { Injectable, signal } from '@angular/core';
import type { Models } from 'appwrite';
import { AppwriteService } from '../appwrite/appwrite.service';

export type AppwriteUser = Models.User<Models.Preferences>;

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<AppwriteUser | null>(null);

  constructor(private readonly appwrite: AppwriteService) {}

  async login(email: string, password: string): Promise<void> {
    await this.appwrite.account.createEmailPasswordSession(email, password);
    const user = await this.appwrite.account.get();
    this.currentUser.set(user);
  }

  async logout(): Promise<void> {
    await this.appwrite.account.deleteSession('current');
    this.currentUser.set(null);
  }

  async getCurrentSession(): Promise<AppwriteUser | null> {
    try {
      const user = await this.appwrite.account.get();
      this.currentUser.set(user);
      return user;
    } catch {
      this.currentUser.set(null);
      return null;
    }
  }
}
