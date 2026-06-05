import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ShellComponent, NavLink } from './shell.component';

describe('ShellComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ShellComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render a toolbar with the app title', () => {
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    const toolbar: HTMLElement = fixture.nativeElement.querySelector('mat-toolbar');
    expect(toolbar).toBeTruthy();
    expect(toolbar.textContent).toContain('HouseHold');
  });

  it('should render bottom nav with Items link', () => {
    const fixture = TestBed.createComponent<ShellComponent>(ShellComponent);
    fixture.detectChanges();
    const nav: HTMLElement = fixture.nativeElement.querySelector('[data-testid="bottom-nav"]');
    expect(nav).toBeTruthy();
    const paths = fixture.componentInstance.navLinks.map((l: NavLink) => l.path);
    expect(paths).toContain('/items');
  });

  it('should render bottom nav with Locations link', () => {
    const fixture = TestBed.createComponent<ShellComponent>(ShellComponent);
    fixture.detectChanges();
    const paths = fixture.componentInstance.navLinks.map((l: NavLink) => l.path);
    expect(paths).toContain('/locations');
  });

  it('should render bottom nav with Settings link', () => {
    const fixture = TestBed.createComponent<ShellComponent>(ShellComponent);
    fixture.detectChanges();
    const paths = fixture.componentInstance.navLinks.map((l: NavLink) => l.path);
    expect(paths).toContain('/settings');
  });

  it('should contain a router-outlet', () => {
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    const outlet = fixture.nativeElement.querySelector('router-outlet');
    expect(outlet).toBeTruthy();
  });
});
