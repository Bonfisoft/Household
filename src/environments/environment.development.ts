export const environment = {
  production: false,
  appwrite: {
    endpoint: 'http://localhost/v1',
    projectId: 'household',
    databaseId: 'household_db',
    collections: {
      household: 'household',
      users: 'users',
    },
  },
};
