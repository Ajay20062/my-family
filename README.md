# Family App

A self-hosted, shared space for a family: calendar, tasks, shopping list, chat, photos and opt-in location sharing. One Node.js process serves both the API and the built React app, and updates appear live for everyone via Socket.IO.

## Requirements

- Node.js 20.19 or newer (Node 22 LTS recommended)
- No database installation required by default (see [Database](#database))

## Getting started

```sh
npm install
npm run build
npm start
```

Then open <http://localhost:4000>. Create an account, create a family, and share the invite code (shown on the Family page) with the rest of the household. To test two users on one computer, use a normal browser window and a private window.

## Features

| Screen   | What it does                                                      |
| -------- | ----------------------------------------------------------------- |
| Home     | Upcoming events, your open tasks, shopping items, latest messages |
| Calendar | Month view, events, reminders, birthdays that repeat yearly       |
| Tasks    | Assign to a member, due dates, mark done, filter by person        |
| Shopping | Shared list with quantities, clear bought items                   |
| Chat     | Live family chat; authors can delete their own messages           |
| Photos   | Upload (up to 5 MB), captions, delete                             |
| Location | Opt-in sharing of your current position, map view, stop any time  |
| Family   | Invite code, member list, log out, leave the family               |

## Database

By default data is stored in the `data/` folder using NeDB, an embedded, file-based database with MongoDB-style queries, so there is nothing to install.

To use MongoDB instead, copy `.env.example` to `.env` and set `MONGODB_URI` (local or Atlas). Existing data is not migrated between the two; photos stay in `data/uploads` either way.

> **Note:** The MongoDB driver has not been run against a real server yet. If you want to try it, use an empty, disposable database:
>
> ```sh
> TEST_MONGODB_URI=mongodb://127.0.0.1:27017/familytest npm test
> ```
>
> On Windows PowerShell: `$env:TEST_MONGODB_URI="mongodb://127.0.0.1:27017/familytest"; npm test`

## Development

```sh
npm run dev     # API on :4000, React with hot reload on :5173
npm test        # API tests
npm run format  # Format all source files with Prettier
```

## Project layout

```
server/   Express API, Socket.IO, authentication (JWT + bcrypt), database layer, API tests
client/   React app (Vite, React Router)
```

## Environment variables

| Variable      | Purpose                                                        |
| ------------- | -------------------------------------------------------------- |
| `PORT`        | HTTP port (default `4000`)                                     |
| `DATA_DIR`    | Where the embedded database and uploads live (default `data/`) |
| `MONGODB_URI` | Set to use MongoDB instead of the embedded database            |
| `JWT_SECRET`  | Optional; generated and stored in `data/` if not provided      |

## Deploy to Vercel

The app can be deployed as a Vercel project with MongoDB Atlas:

1. Create a MongoDB Atlas database and set `MONGODB_URI` to its connection string.
2. Set `JWT_SECRET` to a strong random value.
3. Import the repository into Vercel.
4. Vercel uses `npm run build` and the included `vercel.json` routing automatically.

Vercel serverless functions require MongoDB; the built-in NeDB file database is for local
self-hosting and is not persistent on Vercel. The app's live Socket.IO updates are limited
on serverless platforms, so Vercel deployments use the same REST API with per-screen refreshes.

## Known limits

- Reminders appear in the app only; there are no push or email notifications.
- There is no password reset.
- Location is a snapshot taken when you press the button, not continuous tracking.
- On phones, location sharing and the copy button need HTTPS (localhost is fine on a computer).
- Anyone with the invite code can join, and the code cannot be changed yet.

## Security notes

Before putting the app online:

- Serve it over HTTPS.
- Back up the `data/` folder.
- Set a strong `JWT_SECRET` in the environment rather than relying on the generated one.
