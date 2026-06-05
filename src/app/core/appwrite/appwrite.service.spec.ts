import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { AppwriteService } from './appwrite.service';

describe('AppwriteService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AppwriteService] });
  });

  it('should be created', () => {
    const service = TestBed.inject(AppwriteService);
    expect(service).toBeTruthy();
  });

  it('should expose an account instance', () => {
    const service = TestBed.inject(AppwriteService);
    expect(service.account).toBeDefined();
  });

  it('should expose a databases instance', () => {
    const service = TestBed.inject(AppwriteService);
    expect(service.databases).toBeDefined();
  });
});
