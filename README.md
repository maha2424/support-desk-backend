# Smart Support Desk (Backend)

REST API for a ticket support system. Users register, log in and raise tickets. When a ticket is created, the server calls an AI model (Google Gemini) to assign a **category** and draft a **suggested reply**. Admins review, edit and approve the reply before the user sees it.

This is the backend (Node.js, Express, MongoDB). The React frontend is in a separate repo: [support-desk-frontend](https://github.com/maha2424/support-desk-frontend).

**Live API:** https://support-desk-backend-v6rq.onrender.com
**Live app:** https://YOUR-VERCEL-URL.vercel.app

> The API runs on Render's free tier and sleeps when idle, so the first request can take up to a minute.

## Features

- JWT authentication with bcrypt-hashed passwords
- Role-based access control (`user` and `admin`)
- Users see only their own tickets, admins see all tickets
- AI-generated category and suggested reply on ticket creation
- Admin approval step: the AI draft is edited and approved before it is final
- Filtering by status, category and priority
- Centralized error handling with a consistent JSON error shape
- Safe AI fallback: if the AI call fails or times out, the ticket is still created as "Uncategorized"

## Tech Stack

- **Node.js** and **Express**
- **MongoDB Atlas** with **Mongoose**
- **JSON Web Tokens** and **bcryptjs**
- **Google Gemini API** (called from the server, so the API key never reaches the browser)
- Deployed on **Render**

## Project Structure

```
├── config/         Database connection
├── controllers/    Request handling and business logic
├── middleware/     Auth (protect, authorize) and error handlers
├── models/         Mongoose schemas (User, Ticket)
├── routes/         Express routers
├── services/       AI service (Gemini)
└── server.js       App entry point
```

## API Endpoints

Base URL: `http://localhost:5000` locally. Protected routes need the header `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a user account (role is always `user`) |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/auth/me` | Logged in | Get the current user |

### Tickets

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/tickets` | Logged in | Create a ticket (triggers AI categorization) |
| GET | `/api/tickets` | Logged in | List tickets. Users get their own, admins get all. Supports `?status=&category=&priority=` |
| GET | `/api/tickets/:id` | Owner or admin | Get one ticket |
| PATCH | `/api/tickets/:id/status` | Admin | Update status |
| PATCH | `/api/tickets/:id/reply` | Admin | Edit and approve the reply |
| DELETE | `/api/tickets/:id` | Admin | Delete a ticket |

### Example

```http
POST /api/tickets
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Payment failed",
  "description": "I was charged twice for my subscription this month.",
  "priority": "high"
}
```

The response includes the saved ticket with an AI-assigned `category` (for example `Billing`) and an `aiSuggestedReply`.

## Data Models

**User:** `name`, `email` (unique), `password` (hashed, hidden from queries), `role` (`user` | `admin`), timestamps

**Ticket:** `title`, `description`, `status` (`open` | `in_progress` | `resolved` | `closed`), `priority` (`low` | `medium` | `high`), `category`, `createdBy` (User), `aiSuggestedReply`, `finalReply`, `aiReplyApproved`, timestamps

## AI Integration

1. A new ticket's title and description are sent to Gemini with a prompt asking for JSON: `{ "category": "...", "suggestedReply": "..." }`.
2. The category must be one of `Billing`, `Technical`, `Account`, `Feature Request` or `General`. Anything else becomes `Uncategorized`.
3. The prompt tells the model not to claim any action was already taken (such as a refund).
4. The request has a timeout, and any failure returns the "Uncategorized" fallback, so ticket creation never fails because of the AI.
5. An admin reviews and approves the draft through `PATCH /api/tickets/:id/reply`.

## Getting Started

**Prerequisites:** Node.js 18+, a MongoDB Atlas database, and a Gemini API key from Google AI Studio.

```bash
git clone https://github.com/maha2424/support-desk-backend.git
cd support-desk-backend
npm install
cp .env.example .env
npm run dev
```

The server runs at `http://localhost:5000`.

### Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default 5000; set automatically on Render) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS, for example `http://localhost:5173` |
| `GEMINI_API_KEY` | Google Gemini API key |
| `AI_MODEL` | Gemini model name |

Never commit your `.env` file.

### Creating an admin

Registration always creates a normal user, so nobody can make themselves an admin. To create an admin, register normally, then change the user's `role` to `admin` in MongoDB Atlas and log in again.

## Deployment

- **Database:** MongoDB Atlas, with network access allowing the host.
- **API:** Render web service. Build command `npm install`, start command `npm start`, with the environment variables above.
- **CORS:** `CLIENT_URL` must exactly match the deployed frontend URL, with no trailing slash.

## Error Format

```json
{ "success": false, "message": "Description of the error" }
```

## Related

- Frontend repo: [support-desk-frontend](https://github.com/maha2424/support-desk-frontend) (React, Vite, Axios)

## Author

**maha2424** · Full Stack Developer (React, Node.js, MongoDB)
