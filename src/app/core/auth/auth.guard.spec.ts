import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { authGuard } from './auth.guard';

const mockAuthService = {
  getCurrentSession: vi.fn(),
};

const mockRouter = {
  parseUrl: vi.fn((url: string) => url),
};

describe('authGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
      ],
    });
  });

  it('should allow navigation when session exists', async () => {
    mockAuthService.getCurrentSession.mockResolvedValue({ $id: 'u1' });
    const result = await TestBed.runInInjectionContext(() => authGuard());
    expect(result).toBe(true);
  });

  it('should redirect to /login when no session', async () => {
    mockAuthService.getCurrentSession.mockResolvedValue(null);
    const result = await TestBed.runInInjectionContext(() => authGuard());
    const router = TestBed.inject(Router);
    expect(result).toEqual(router.parseUrl('/login'));
  });
});
