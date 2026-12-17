const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_jwt_secret_for_taskflow_verification_only_12345';
process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = 'http://localhost:5173';

const createApp = require('../app');

let mongod;
let server;
let baseUrl;

const apiRequest = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
};

describe('TaskFlow End-to-End API & RBAC Verification', () => {
  let adminToken;
  let adminId;
  let memberToken;
  let memberId;
  let createdTaskId;
  let adminOnlyTaskId;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await mongoose.connect(uri);

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('0. Serves root /, /api, /api/health, and allows Vercel CORS origins', async () => {
    const rootRes = await fetch(baseUrl.replace(/\/api$/, '/'));
    assert.equal(rootRes.status, 200);
    const rootJson = await rootRes.json();
    assert.equal(rootJson.success, true);

    const apiRes = await fetch(baseUrl, {
      headers: { Origin: 'https://task-flow-web-final.vercel.app' },
    });
    assert.equal(apiRes.status, 200);
    assert.equal(
      apiRes.headers.get('access-control-allow-origin'),
      'https://task-flow-web-final.vercel.app'
    );

    const healthRes = await apiRequest('/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.data.status, 'healthy');
  });

  it('1. Registers first user as admin and second user as standard member', async () => {
    const res1 = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Admin User',
        email: 'admin@taskflow.io',
        password: 'Password123!',
      }),
    });
    assert.equal(res1.status, 201);
    assert.equal(res1.data.user.role, 'admin');
    assert.ok(res1.data.token);
    adminToken = res1.data.token;
    adminId = res1.data.user._id;

    const res2 = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Team Member',
        email: 'member@taskflow.io',
        password: 'Password123!',
      }),
    });
    assert.equal(res2.status, 201);
    assert.equal(res2.data.user.role, 'user');
    memberToken = res2.data.token;
    memberId = res2.data.user._id;
  });

  it('2. Logs in with valid credentials and rejects invalid credentials', async () => {
    const valid = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@taskflow.io', password: 'Password123!' }),
    });
    assert.equal(valid.status, 200);
    assert.ok(valid.data.token);

    const invalid = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@taskflow.io', password: 'WrongPassword' }),
    });
    assert.equal(invalid.status, 401);
    assert.equal(invalid.data.success, false);
  });

  it('3. Enforces auth middleware and fetches /api/auth/me', async () => {
    const unauth = await apiRequest('/auth/me');
    assert.equal(unauth.status, 401);

    const me = await apiRequest('/auth/me', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'admin@taskflow.io');
  });

  it('4. Admin creates & assigns tasks; standard user cannot create or delete tasks', async () => {
    const forbiddenCreate = await apiRequest('/tasks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ title: 'Unauthorized Task' }),
    });
    assert.equal(forbiddenCreate.status, 403);

    const createAssigned = await apiRequest('/tasks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title: 'Build Kanban Persistence',
        description: 'Ensure drag and drop saves status to MongoDB',
        priority: 'High',
        status: 'To Do',
        assignedTo: memberId,
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    });
    assert.equal(createAssigned.status, 201);
    createdTaskId = createAssigned.data.task._id;
    assert.equal(createAssigned.data.task.assignedTo._id, memberId);

    const createAdminTask = await apiRequest('/tasks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title: 'Executive Audit Review',
        priority: 'Medium',
        status: 'In Progress',
        assignedTo: adminId,
        dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // Overdue
      }),
    });
    assert.equal(createAdminTask.status, 201);
    adminOnlyTaskId = createAdminTask.data.task._id;
  });

  it('5. Enforces RBAC task visibility and blocks unauthorized reassignment or deletion', async () => {
    const adminList = await apiRequest('/tasks', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminList.status, 200);
    assert.equal(adminList.data.count, 2);

    const memberList = await apiRequest('/tasks', {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(memberList.status, 200);
    assert.equal(memberList.data.count, 1);
    assert.equal(memberList.data.tasks[0]._id, createdTaskId);

    // Member cannot view Admin's task
    const forbiddenView = await apiRequest(`/tasks/${adminOnlyTaskId}`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(forbiddenView.status, 403);

    // Member cannot reassign their task
    const forbiddenReassign = await apiRequest(`/tasks/${createdTaskId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ assignedTo: adminId }),
    });
    assert.equal(forbiddenReassign.status, 403);

    // Member cannot delete tasks
    const forbiddenDelete = await apiRequest(`/tasks/${createdTaskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(forbiddenDelete.status, 403);
  });

  it('6. Persists Kanban status transitions & task updates', async () => {
    const statusPatch = await apiRequest(`/tasks/${createdTaskId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ status: 'In Progress' }),
    });
    assert.equal(statusPatch.status, 200);
    assert.equal(statusPatch.data.task.status, 'In Progress');

    const moveCompleted = await apiRequest(`/tasks/${createdTaskId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ status: 'Completed' }),
    });
    assert.equal(moveCompleted.status, 200);
    assert.equal(moveCompleted.data.task.status, 'Completed');

    // Verify persistence on fresh GET
    const fetched = await apiRequest(`/tasks/${createdTaskId}`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(fetched.status, 200);
    assert.equal(fetched.data.task.status, 'Completed');
  });

  it('7. Supports search, filters, and sorting against MongoDB records', async () => {
    const searchRes = await apiRequest('/tasks?search=Kanban', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.count, 1);

    const overdueRes = await apiRequest('/tasks?deadline=overdue', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(overdueRes.status, 200);
    assert.equal(overdueRes.data.count, 1);
    assert.equal(overdueRes.data.tasks[0]._id, adminOnlyTaskId);
  });

  it('8. Computes dynamic dashboard stats and activity feed', async () => {
    const adminStats = await apiRequest('/dashboard/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.data.stats.totalTasks, 2);
    assert.equal(adminStats.data.stats.completedTasks, 1);
    assert.equal(adminStats.data.stats.inProgressTasks, 1);
    assert.equal(adminStats.data.stats.overdueTasks, 1);
    assert.equal(adminStats.data.stats.completionPercentage, 50);

    const activities = await apiRequest('/dashboard/activities', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(activities.status, 200);
    assert.ok(activities.data.activities.length >= 3);
  });

  it('9. Supports user profile update, team listing, and admin task deletion', async () => {
    const usersRes = await apiRequest('/users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(usersRes.status, 200);
    assert.equal(usersRes.data.count, 2);

    const updateName = await apiRequest(`/users/${memberId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ name: 'Updated Member' }),
    });
    assert.equal(updateName.status, 200);
    assert.equal(updateName.data.user.name, 'Updated Member');

    const deleteRes = await apiRequest(`/tasks/${adminOnlyTaskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(deleteRes.status, 200);
  });
});
