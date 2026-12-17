# TaskFlow — Team Task Management SaaS

TaskFlow is a full-stack Team Task Management SaaS web application built with the **MERN stack** (MongoDB, Express.js, React, Node.js). It provides role-based workspace management, drag-and-drop Kanban execution, real-time analytics, deadline tracking, and full MongoDB persistence.

---

## Key Features

- **Authentication & Role-Based Authorization (JWT + bcryptjs)**
  - Secure user signup, login, remember-me persistence, password reset flow, and protected routes.
  - First registered account automatically initializes as workspace **Admin**; subsequent signups default to **Member** (`user`).
  - Backend-enforced RBAC: Admins can create/edit/delete/assign tasks and manage team members; Members can view assigned tasks, update permitted details, change task status, and track personal analytics.
- **Executive Dashboard**
  - Dynamic KPIs from MongoDB: Total Tasks, Completed, In Progress, Pending (To Do), Overdue, and Completion Percentage.
  - Interactive **Recharts** visualizations: 7-day Weekly Productivity area chart and Priority Distribution bar chart.
  - Upcoming Deadlines radar and live Activity feed.
- **My Tasks Workspace**
  - Card & List view toggles, task creation/editing/detail/delete modals with confirmation dialogs.
  - Server-side search by title, filter by status, priority, assignee, and deadline, plus sorting by newest, oldest, or due date.
- **Drag-and-Drop Kanban Board (`@dnd-kit`)**
  - Smooth drag-and-drop across **To Do**, **In Progress**, and **Completed** columns with optimistic UI updates and instant MongoDB persistence (`PATCH /api/tasks/:id/status`).
- **Team Directory & Management**
  - View team members, role badges, assigned/completed task counts, and progress bars. Admins can add, edit, promote/demote, or remove members.
- **Deadlines & Calendar View**
  - Prioritized Overdue and Upcoming task lists with urgent deadline highlights plus an interactive monthly Calendar view.
- **Account Settings**
  - Update profile name, rotate password with current-password verification, review role permissions, and sign out securely.

---

## Project Structure

```text
taskflow/
├── backend/
│   ├── config/db.js               # Mongoose MongoDB / Atlas connection
│   ├── controllers/               # Auth, Task, User, Dashboard business logic
│   ├── middleware/                # JWT protect, RBAC authorize, error handling
│   ├── models/                    # User, Task, Activity Mongoose schemas
│   ├── routes/                    # REST API route definitions
│   ├── tests/api.test.js          # End-to-end API & RBAC integration tests
│   ├── utils/                     # JWT generator, activity logger, DB seeder
│   ├── app.js                     # Express app configuration & CORS
│   ├── server.js                  # HTTP server bootstrap
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/            # Modals, badges, loaders, logo, route guards
│   │   ├── context/               # AuthContext & ToastContext
│   │   ├── hooks/                 # useDebounce
│   │   ├── layouts/               # Responsive DashboardLayout & sidebar
│   │   ├── pages/                 # Landing, Signup, Login, Dashboard, Tasks, Kanban, Team, Deadlines, Settings
│   │   ├── services/              # Axios client with JWT interceptors
│   │   ├── utils/                 # Date & deadline formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── vercel.json                # SPA rewrite rules for Vercel
│   ├── .env.example
│   └── package.json
├── render.yaml                    # Render backend deployment blueprint
├── .gitignore
└── README.md
```

---

## Local Development Setup

### Prerequisites
- **Node.js** v18+ and **npm**
- A **MongoDB Atlas** cluster (recommended) or local MongoDB Community Server

### 1. Configure MongoDB Atlas
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free M0 cluster.
2. Under **Database Access**, create a database user with read/write permissions and save the username and password.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for cloud hosting like Render).
4. Click **Connect -> Drivers** and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/taskflow?retryWrites=true&w=majority
   ```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/taskflow?retryWrites=true&w=majority
JWT_SECRET=your_super_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```
Optional — seed sample team members and tasks into your MongoDB database:
```bash
npm run seed
```
Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```
Start the Vite development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Running Automated Verification Tests

The backend includes an automated integration test suite covering registration, login, invalid credential rejection, JWT protection, RBAC permissions, task CRUD, Kanban status persistence, search/filters, and dynamic dashboard analytics:
```bash
cd backend
npm test
```

Build the frontend production bundle to verify zero compilation or bundling errors:
```bash
cd frontend
npm run build
```

---

## REST API Reference

| Group | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public | Register account (1st user = Admin) |
| **Auth** | `POST /api/auth/login` | Public | Authenticate & issue JWT |
| **Auth** | `GET /api/auth/me` | Private | Fetch logged-in user profile |
| **Auth** | `POST /api/auth/forgot-password` | Public | Request password reset token |
| **Auth** | `POST /api/auth/reset-password` | Public | Reset password with token |
| **Tasks** | `POST /api/tasks` | Admin | Create & assign a task |
| **Tasks** | `GET /api/tasks` | Private | List tasks with search/filter/sort (scoped by role) |
| **Tasks** | `GET /api/tasks/:id` | Private | Fetch task details (scoped by role) |
| **Tasks** | `PUT /api/tasks/:id` | Private | Update task details (Admin or assignee for permitted fields) |
| **Tasks** | `PATCH /api/tasks/:id/status` | Private | Update Kanban status (`To Do`, `In Progress`, `Completed`) |
| **Tasks** | `DELETE /api/tasks/:id` | Admin | Delete task |
| **Users** | `GET /api/users` | Private | List team members & task counts |
| **Users** | `POST /api/users` | Admin | Add a team member |
| **Users** | `GET /api/users/:id` | Private | Get user profile & task stats |
| **Users** | `PUT /api/users/:id` | Self / Admin | Update name, password, or role (Admin only for roles) |
| **Users** | `DELETE /api/users/:id` | Admin | Remove team member & unassign tasks |
| **Dashboard** | `GET /api/dashboard/stats` | Private | Dynamic counts, charts, and upcoming deadlines |
| **Dashboard** | `GET /api/dashboard/activities` | Private | Recent activity timeline |

---

## Deployment Guide

### GitHub
Ensure `.gitignore` is intact so `.env` and `node_modules` are never committed:
```bash
git init
git add .
git commit -m "Initial TaskFlow MERN SaaS implementation"
git branch -M main
git remote add origin https://github.com/<your-username>/taskflow.git
git push -u origin main
```

### Deploy Backend on Render
1. Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repository (or deploy directly using `render.yaml`).
2. Set **Root Directory** to `backend`.
3. **Build Command**: `npm install`
4. **Start Command**: `npm start`
5. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = strong random secret
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = your Vercel frontend URL (e.g., `https://taskflow-app.vercel.app`)

### Deploy Frontend on Vercel
1. Import your GitHub repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend` and **Framework Preset** to `Vite`.
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
4. Deploy. `frontend/vercel.json` automatically configures SPA routing rewrites.
