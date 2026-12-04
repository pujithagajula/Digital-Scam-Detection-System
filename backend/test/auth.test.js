import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createServer } from "node:http";
import { createApp } from "../src/app.js";
import User from "../src/models/User.js";

const TEST_SECRET = "test-only-secret-that-is-at-least-32-characters";
const records = new Map();
let server;
let baseUrl;

function getSessionCookie(response) {
  const setCookie = response.headers.get("set-cookie");
  assert.ok(setCookie, "Expected authentication cookie to be set");
  return setCookie.split(";")[0];
}

function createQuery(value) {
  return {
    select() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

const TestUser = {
  findOne({ email }) {
    return createQuery(records.get(email) || null);
  },
  findById(id) {
    return createQuery([...records.values()].find((user) => user._id === id) || null);
  },
  async create({ name, email, password }) {
    if (records.has(email)) {
      const error = new Error("Duplicate email");
      error.code = 11000;
      throw error;
    }
    const user = {
      _id: `test-user-${records.size + 1}`,
      name,
      email,
      password: await bcrypt.hash(password, 4),
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      async comparePassword(candidate) {
        return bcrypt.compare(candidate, this.password);
      },
    };
    records.set(email, user);
    return user;
  },
};

before(async () => {
  records.clear();
  const app = createApp({
    UserModel: TestUser,
    jwtSecret: TEST_SECRET,
    jwtExpiresIn: "10m",
    corsOrigins: ["http://localhost:5173"],
  });
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("health endpoint responds", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "SAMEORIGIN");
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.database, "not_connected");
});

test("API and authentication rate limits return JSON 429 responses", async () => {
  const limitedApp = createApp({
    UserModel: TestUser,
    jwtSecret: TEST_SECRET,
    apiRateLimitMax: 10,
    authRateLimitMax: 2,
    rateLimitWindowMs: 60_000,
  });
  const limitedServer = createServer(limitedApp);
  await new Promise((resolve) => limitedServer.listen(0, "127.0.0.1", resolve));
  const limitedUrl = `http://127.0.0.1:${limitedServer.address().port}`;

  try {
    const login = () => fetch(`${limitedUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "missing@example.com", password: "A-strong-test-password" }),
    });
    assert.equal((await login()).status, 401);
    assert.equal((await login()).status, 401);
    const limited = await login();
    assert.equal(limited.status, 429);
    assert.match((await limited.json()).message, /Too many sign-in attempts/);
    assert.ok(limited.headers.has("ratelimit"));
  } finally {
    await new Promise((resolve, reject) => limitedServer.close((error) => error ? reject(error) : resolve()));
  }
});

test("User model hashes passwords before save and excludes them from JSON", async () => {
  const document = new User({ name: "Schema Test", email: "schema@example.com", password: "A-strong-test-password" });
  await new Promise((resolve, reject) => {
    User.schema.s.hooks.execPre("save", document, (error) => error ? reject(error) : resolve());
  });

  assert.notEqual(document.password, "A-strong-test-password");
  assert.equal(await document.comparePassword("A-strong-test-password"), true);
  assert.equal(Object.hasOwn(document.toJSON(), "password"), false);
  assert.equal(User.schema.path("password").options.select, false);
});

test("registration hashes the password and returns a usable JWT", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Test User", email: " TEST@example.com ", password: "A-strong-test-password" }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.user.email, "test@example.com");
  assert.equal(body.user.name, "Test User");
  assert.equal("token" in body, false);
  const cookie = getSessionCookie(response);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
  assert.equal("password" in body.user, false);
  assert.notEqual(records.get("test@example.com").password, "A-strong-test-password");
  assert.equal(await bcrypt.compare("A-strong-test-password", records.get("test@example.com").password), true);
  const token = decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1));
  assert.equal(jwt.verify(token, TEST_SECRET).sub, "test-user-1");
});

test("duplicate registration is rejected", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Another User", email: "test@example.com", password: "A-strong-test-password" }),
  });
  assert.equal(response.status, 409);
});

test("registration validates input", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "A", email: "not-an-email", password: "123" }),
  });
  assert.equal(response.status, 400);
});

test("login checks the password and returns an HttpOnly session cookie", async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "TEST@example.com", password: "A-strong-test-password" }),
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.user.email, "test@example.com");
  assert.equal("token" in body, false);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
});

test("login rejects incorrect credentials", async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "test@example.com", password: "wrong-password" }),
  });
  assert.equal(response.status, 401);
});

test("profile is protected and omits the password", async () => {
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "test@example.com", password: "A-strong-test-password" }),
  });
  const cookie = getSessionCookie(loginResponse);
  const token = decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1));

  const unauthorized = await fetch(`${baseUrl}/api/users/me`);
  assert.equal(unauthorized.status, 401);

  const response = await fetch(`${baseUrl}/api/users/me`, {
    headers: { Cookie: cookie },
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.user.email, "test@example.com");
  assert.equal("password" in body.user, false);

  const bearerResponse = await fetch(`${baseUrl}/api/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(bearerResponse.status, 200);
});

test("logout clears the authentication cookie", async () => {
  const response = await fetch(`${baseUrl}/api/auth/logout`, { method: "POST" });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(response.headers.get("set-cookie"), /Expires=/i);
});

test("CORS permits the configured frontend and credentials", async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "http://localhost:5173" },
  });
  assert.equal(response.headers.get("access-control-allow-origin"), "http://localhost:5173");
  assert.equal(response.headers.get("access-control-allow-credentials"), "true");
});
