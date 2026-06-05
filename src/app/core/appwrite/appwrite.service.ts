import { Injectable } from '@angular/core';
import { Client, Account, Databases } from 'appwrite';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AppwriteService {
  private readonly client: Client;
  readonly account: Account;
  readonly databases: Databases;

  constructor() {
    this.client = new Client()
      .setEndpoint(environment.appwrite.endpoint)
      .setProject(environment.appwrite.projectId);

    this.account = new Account(this.client);
    this.databases = new Databases(this.client);
  }
}
