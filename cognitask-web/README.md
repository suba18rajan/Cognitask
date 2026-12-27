# Cognitask Web (Angular 19)

Standalone-component frontend for the Cognitask ASP.NET Core API.

## Run it

**1. API** (from the repository root). The JWT key is not in `appsettings.json`, so set it once if you have not already.
Use any random string of at least 32 characters.

```bash
cd src/Cognitask.Api
dotnet user-secrets list
dotnet user-secrets set "JwtSettings:SecretKey" "$(openssl rand -base64 48)"   # only if not listed
dotnet ef database update                                                       # only if the database is not current
dotnet dev-certs https --trust
dotnet run --launch-profile https
```

On Windows PowerShell without `openssl`, type the random string yourself in place of `$(...)`.

**2. Frontend** (Node 18.19+, 20.11+ or 22)

```bash
cd frontend/cognitask-web
npm install
npx ng serve        # or: npm start, or plain `ng serve` if the CLI is installed globally
```

Open http://localhost:4200. Keep that port: the API's CORS policy allows only `localhost:4200`.

## Endpoints used

| Method | Route | Used for |
| --- | --- | --- |
| POST | `/api/auth/register`, `/login`, `/refresh-token`, `/logout` | Authentication |
| GET | `/api/auth/me` | Logged-in user |
| GET, POST | `/api/projects` | List (paged), create |
| GET, PUT, DELETE | `/api/projects/{id}` | View, edit, delete |
| GET, POST | `/api/projects/{projectId}/tasks` | List (paged), create |
| GET, PUT, DELETE | `/api/tasks/{id}` | View, edit, delete |
| PATCH | `/api/tasks/{id}/status`, `/api/tasks/{id}/priority` | Status, priority |

## Behaviour that follows from the API

- No statistics or "all tasks" endpoint: the dashboard and "All projects" view read each project's tasks.
  The API allows 100 requests a minute, so with many projects (roughly 90 or more) you will see HTTP 429.
- No search or filter parameters: tasks are filtered and paged in the browser.
- Task `PUT` changes only title and description; status and priority use `PATCH`.
- Tokens are kept in `localStorage`, because the API returns the refresh token in the response body.
  Any script running on the page could read it, so avoid third-party scripts.
- A production build calls `/api` on the same origin. To host the API elsewhere, change
  `src/environments/environment.ts` and add the frontend origin to the API's CORS policy.

## Build verification checklist

- [ ] `npm install` finishes without peer dependency errors
- [ ] `npm run build` finishes with no TypeScript or template errors
- [ ] `npx ng serve` opens the sign-in page with an empty console
- [ ] Register a user, log out, log in again; a wrong password shows an error
- [ ] Visiting `/projects` while signed out redirects to login, then returns after signing in
- [ ] Create, view, edit and delete a project
- [ ] With 10 or more projects, Next and Previous work
- [ ] Create, view, edit and delete a task
- [ ] Change status and priority in the table, reload, and confirm they persisted
- [ ] Search and filter tasks; clear the filters
- [ ] Dashboard counts match the task list
- [ ] Created times show your local time
- [ ] After 15 minutes the next action succeeds (token refresh)
- [ ] Log out in one tab: the other tab returns to sign-in
- [ ] At 375 px width the menu opens and tables stack as cards
