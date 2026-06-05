import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { AppwriteService } from '../appwrite/appwrite.service';
import { AuthService } from './auth.service';

const mockAccount = {
  createEmailPasswordSession: vi.fn(),
  deleteSession: vi.fn(),
  get: vi.fn(),
};

const mockAppwrite = { account: mockAccount };

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: AppwriteService, useValue: mockAppwrite },
      ],
    });
  });

  it('should be created', () => {
    const service = TestBed.inject(AuthService);
    expect(service).toBeTruthy();
  });

  it('should expose a currentUser signal initialised to null', () => {
    const service = TestBed.inject(AuthService);
    expect(service.currentUser()).toBeNull();
  });

  it('login() should call account.createEmailPasswordSession', async () => {
    mockAccount.createEmailPasswordSession.mockResolvedValue({ userId: 'u1' });
    mockAccount.get.mockResolvedValue({ $id: 'u1', email: 'a@b.com', name: 'Test' });
    const service = TestBed.inject(AuthService);
    await service.login('a@b.com', 'password');
    expect(mockAccount.createEmailPasswordSession).toHaveBeenCalledWith('a@b.com', 'password');
  });

  it('login() should update currentUser signal on success', async () => {
    const fakeUser = { $id: 'u1', email: 'a@b.com', name: 'Test' };
    mockAccount.createEmailPasswordSession.mockResolvedValue({ userId: 'u1' });
    mockAccount.get.mockResolvedValue(fakeUser);
    const service = TestBed.inject(AuthService);
    await service.login('a@b.com', 'password');
    expect(service.currentUser()).toEqual(fakeUser);
  });

  it('logout() should call account.deleteSession and clear currentUser', async () => {
    mockAccount.deleteSession.mockResolvedValue({});
    const service = TestBed.inject(AuthService);
    await service.logout();
    expect(mockAccount.deleteSession).toHaveBeenCalledWith('current');
    expect(service.currentUser()).toBeNull();
  });

  it('getCurrentSession() resolves to user when session exists', async () => {
    const fakeUser = { $id: 'u1', email: 'a@b.com', name: 'Test' };
    mockAccount.get.mockResolvedValue(fakeUser);
    const service = TestBed.inject(AuthService);
    const result = await service.getCurrentSession();
    expect(result).toEqual(fakeUser);
  });

  it('getCurrentSession() resolves to null when no session', async () => {
    mockAccount.get.mockRejectedValue(new Error('Unauthorized'));
    const service = TestBed.inject(AuthService);
    const result = await service.getCurrentSession();
    expect(result).toBeNull();
  });
});
