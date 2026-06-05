import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatStepperModule } from '@angular/material/stepper';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../core/auth/auth.service';
import { AppwriteService } from '../../core/appwrite/appwrite.service';
import { environment } from '../../../environments/environment';
import { ID } from 'appwrite';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatStepperModule,
    MatSelectModule,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly appwrite = inject(AppwriteService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hidePassword = signal(true);

  readonly accountForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  readonly householdForm = this.fb.nonNullable.group({
    householdName: ['My Home', [Validators.required, Validators.minLength(2)]],
    timezone: [Intl.DateTimeFormat().resolvedOptions().timeZone, Validators.required],
    currency: ['AUD', Validators.required],
  });

  readonly timezones = Intl.supportedValuesOf('timeZone');
  readonly currencies = ['AUD', 'USD', 'EUR', 'GBP', 'NZD', 'CAD', 'JPY', 'CNY'];

  async onFinish(): Promise<void> {
    if (this.accountForm.invalid || this.householdForm.invalid) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const { name, email, password } = this.accountForm.getRawValue();
      const { householdName, timezone, currency } = this.householdForm.getRawValue();

      await this.appwrite.account.create(ID.unique(), email, password, name);
      await this.auth.login(email, password);

      await this.appwrite.databases.createDocument(
        environment.appwrite.databaseId,
        environment.appwrite.collections.household,
        ID.unique(),
        { name: householdName, timezone, currency, ownerId: this.auth.currentUser()?.$id },
      );

      await this.router.navigateByUrl('/items');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      this.error.set(msg);
    } finally {
      this.loading.set(false);
    }
  }
}
