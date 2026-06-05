import { describe, it, expect } from 'vitest';
import { routes } from './app.routes';
import { ShellComponent } from './shell/shell.component';
import { authGuard } from './core/auth/auth.guard';

describe('app routes', () => {
  it('should define a lazy /login route', () => {
    const route = routes.find((r) => r.path === 'login');
    expect(route).toBeDefined();
    expect(route?.loadComponent).toBeDefined();
  });

  it('should define a lazy /register route', () => {
    const route = routes.find((r) => r.path === 'register');
    expect(route).toBeDefined();
    expect(route?.loadComponent).toBeDefined();
  });

  it('should define a shell layout route at the root path', () => {
    const shell = routes.find((r) => r.path === '');
    expect(shell).toBeDefined();
    expect(shell?.component).toBe(ShellComponent);
  });

  it('should protect the shell route with authGuard', () => {
    const shell = routes.find((r) => r.path === '');
    expect(shell?.canActivate).toContain(authGuard);
  });

  it('should define a redirect from empty child path to items', () => {
    const shell = routes.find((r) => r.path === '');
    const redirect = shell?.children?.find((r) => r.path === '');
    expect(redirect).toBeDefined();
    expect(redirect?.redirectTo).toBe('items');
  });

  it('should define a lazy items child route', () => {
    const shell = routes.find((r) => r.path === '');
    const route = shell?.children?.find((r) => r.path === 'items');
    expect(route).toBeDefined();
    expect(route?.loadComponent).toBeDefined();
  });

  it('should define a lazy locations child route', () => {
    const shell = routes.find((r) => r.path === '');
    const route = shell?.children?.find((r) => r.path === 'locations');
    expect(route).toBeDefined();
    expect(route?.loadComponent).toBeDefined();
  });

  it('should define a lazy settings child route', () => {
    const shell = routes.find((r) => r.path === '');
    const route = shell?.children?.find((r) => r.path === 'settings');
    expect(route).toBeDefined();
    expect(route?.loadComponent).toBeDefined();
  });

  it('should define a wildcard route that redirects to /login', () => {
    const wildcard = routes.find((r) => r.path === '**');
    expect(wildcard).toBeDefined();
    expect(wildcard?.redirectTo).toBe('/login');
  });
});
