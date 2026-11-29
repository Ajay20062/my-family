# Family App

A shared space for a family: calendar, tasks, shopping list, chat, photos and location.

## Run it

Needs Node.js 20.19 or newer (22 LTS recommended).

    npm install
    npm run build
    npm start

Open http://localhost:4000. Create an account, create a family, then give the invite code
(on the Family page) to others. To try two users on one computer, use a normal window and
a private window.

## Features

| Screen | What it does |
|---|---|
| Home | Upcoming events, your tasks, shopping items, latest messages |
| Calendar | Month view, events, reminders, yearly birthdays |
| Tasks | Assign to a member, due dates, mark done, filter by person |
| Shopping | Shared list with quantities, clear bought items |
| Chat | Live family chat; delete your own messages |
| Photos | Upload (up to 5 MB), captions, delete |
| Location | Opt-in sharing of your current position, map view, stop any time |
| Family | Invite code, member list, log out, leave |

## Database

By default data is saved in the `data/` folder using NeDB, an embedded database with
MongoDB-style queries, so there is nothing to install.

To use MongoDB, copy `.env.example` to `.env` and set `MONGODB_URI` (local or Atlas).
Existing data is not moved between the two. Photos stay in `data/uploads` either way.
The MongoDB driver has not been run against a real server yet. To test it, use an EMPTY,
disposable database:

    TEST_MONGODB_URI=mongodb://127.0.0.1:27017/familytest npm test

(Windows PowerShell: `$env:TEST_MONGODB_URI="..."; npm test`)

## Development

    npm run dev     # API on :4000, React with hot reload on :5173
    npm test        # API tests

## Project layout

    server/   Express API, Socket.IO, login (JWT + bcrypt), database layer
    client/   React app (Vite, React Router)
    tests/    API tests

## Limits

- Reminders appear in the app only; there are no push or email notifications.
- No password reset.
- Location is a snapshot taken when you press the button, not continuous tracking.
- On phones, location sharing and the copy button need HTTPS (localhost is fine on a computer).
- Anyone with the invite code can join, and the code cannot be changed yet.
- Before putting it online, serve it over HTTPS and keep the `data/` folder backed up.
