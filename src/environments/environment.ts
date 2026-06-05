export const environment = {
  production: true,
  appwrite: {
    endpoint: 'https://YOUR_APPWRITE_ENDPOINT/v1',
    projectId: 'YOUR_PROJECT_ID',
    databaseId: 'household_db',
    collections: {
      household: 'household',
      users: 'users',
    },
  },
};
