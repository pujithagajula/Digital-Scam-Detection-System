import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { createServer } from "node:http";
import { createApp } from "../src/app.js";

const TEST_SECRET = "phase-six-tests-use-a-private-secret-at-least-32";
const users = new Map();
const scans = [];
const reports = [];
let server;
let baseUrl;
let firstCookie;
let secondCookie;

function matchesFilter(entry, filter) {
  if (entry.userId !== filter.userId) return false;
  if (filter.scanType && entry.scanType !== filter.scanType) return false;
  if (filter.riskLevel && entry.riskLevel !== filter.riskLevel) return false;
  if (filter.$or && !filter.$or.some((condition) => {
    const [field, expression] = Object.entries(condition)[0];
    const value = entry[field];
    return Array.isArray(value)
      ? value.some((item) => expression.test(item))
      : expression.test(value || "");
  })) return false;
  return true;
}

function query(value) {
  let skip = 0;
  let limit = Infinity;
  return {
    select() {
      return this;
    },
    sort() {
      return this;
    },
    skip(count) {
      skip = count;
      return this;
    },
    limit(count) {
      limit = count;
      return this;
    },
    lean() {
      return Promise.resolve(Array.isArray(value) ? value.slice(skip, skip + limit) : value);
    },
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

const TestUser = {
  findOne({ email }) {
    return query(users.get(email) || null);
  },
  findById(id) {
    return query([...users.values()].find((user) => user._id === id) || null);
  },
  async create({ name, email, password }) {
    const user = {
      _id: `phase-six-user-${users.size + 1}`,
      name,
      email,
      password: await bcrypt.hash(password, 4),
      async comparePassword(candidate) {
        return bcrypt.compare(candidate, this.password);
      },
    };
    users.set(email, user);
    return user;
  },
};

const TestMessageScan = {
  async create(scan) {
    const entry = {
      ...scan,
      _id: scans.length.toString(16).padStart(24, "0"),
      createdAt: new Date(Date.now() + scans.length),
    };
    scans.push(entry);
    return entry;
  },
  find(filter) {
    return query(scans.filter((scan) => matchesFilter(scan, filter)).sort((a, b) => b.createdAt - a.createdAt));
  },
  countDocuments(filter) {
    return Promise.resolve(scans.filter((scan) => matchesFilter(scan, filter)).length);
  },
  async findOneAndDelete({ _id, userId }) {
    const index = scans.findIndex((scan) => scan._id === _id && scan.userId === userId);
    if (index < 0) return null;
    return scans.splice(index, 1)[0];
  },
};

const TestScamReport = {
  async create(report) {
    const entry = {
      ...report,
      _id: `report-${reports.length + 1}`,
      createdAt: new Date(Date.now() + reports.length),
    };
    reports.push(entry);
    return entry;
  },
  find(filter) {
    return query(reports.filter((report) => report.userId === filter.userId).sort((a, b) => b.createdAt - a.createdAt));
  },
};

async function postJson(path, body, cookie = firstCookie) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

before(async () => {
  users.clear();
  scans.length = 0;
  reports.length = 0;
  const app = createApp({
    UserModel: TestUser,
    MessageScanModel: TestMessageScan,
    ScamReportModel: TestScamReport,
    jwtSecret: TEST_SECRET,
  });
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const firstUser = await postJson("/api/auth/register", {
    name: "First User",
    email: "phase-six-first@example.com",
    password: "A-strong-test-password",
  }, null);
  assert.equal(firstUser.status, 201);
  firstCookie = firstUser.headers.get("set-cookie").split(";")[0];

  const secondUser = await postJson("/api/auth/register", {
    name: "Second User",
    email: "phase-six-second@example.com",
    password: "A-strong-test-password",
  }, null);
  assert.equal(secondUser.status, 201);
  secondCookie = secondUser.headers.get("set-cookie").split(";")[0];
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("authenticated scan history filters by type and risk and paginates", async () => {
  await postJson("/api/detection/message", { message: "Your bank account will be blocked. Share your OTP now." });
  await postJson("/api/detection/url", { url: "https://example.com" });
  await postJson("/api/detection/call", { description: "The courier called to confirm delivery this afternoon." });

  const filtered = await fetch(`${baseUrl}/api/detection/history?scanType=MESSAGE&riskLevel=HIGH_RISK&page=1&limit=1`, {
    headers: { Cookie: firstCookie },
  });
  const filteredBody = await filtered.json();
  assert.equal(filtered.status, 200);
  assert.equal(filteredBody.scans.length, 1);
  assert.equal(filteredBody.scans[0].scanType, "MESSAGE");
  assert.equal(filteredBody.scans[0].riskLevel, "HIGH_RISK");
  assert.equal(filteredBody.pagination.total, 1);
  assert.equal(filteredBody.pagination.totalPages, 1);

  const page = await fetch(`${baseUrl}/api/detection/history?page=1&limit=2`, {
    headers: { Cookie: firstCookie },
  });
  const pageBody = await page.json();
  assert.equal(pageBody.scans.length, 2);
  assert.equal(pageBody.pagination.total, 3);
  assert.equal(pageBody.pagination.totalPages, 2);

  const search = await fetch(`${baseUrl}/api/detection/history?search=OTP`, {
    headers: { Cookie: firstCookie },
  });
  const searchBody = await search.json();
  assert.equal(searchBody.scans.length, 1);
  assert.equal(searchBody.scans[0].scanType, "MESSAGE");
});

test("history requires authentication and never exposes another user's records", async () => {
  const unauthenticated = await fetch(`${baseUrl}/api/detection/history`);
  assert.equal(unauthenticated.status, 401);

  const secondUserHistory = await fetch(`${baseUrl}/api/detection/history`, {
    headers: { Cookie: secondCookie },
  });
  const body = await secondUserHistory.json();
  assert.equal(secondUserHistory.status, 200);
  assert.deepEqual(body.scans, []);
  assert.equal(body.pagination.total, 0);
});

test("history validates filters and pagination", async () => {
  const badFilter = await fetch(`${baseUrl}/api/detection/history?scanType=UNKNOWN`, {
    headers: { Cookie: firstCookie },
  });
  const badPage = await fetch(`${baseUrl}/api/detection/history?page=0`, {
    headers: { Cookie: firstCookie },
  });
  const badLimit = await fetch(`${baseUrl}/api/detection/history?limit=51`, {
    headers: { Cookie: firstCookie },
  });
  assert.equal(badFilter.status, 400);
  assert.equal(badPage.status, 400);
  assert.equal(badLimit.status, 400);
});

test("scan deletion is authenticated and scoped to the owning user", async () => {
  const owned = scans.find((scan) => scan.userId === "phase-six-user-1");
  const crossUserDelete = await fetch(`${baseUrl}/api/detection/history/${owned._id}`, {
    method: "DELETE",
    headers: { Cookie: secondCookie },
  });
  assert.equal(crossUserDelete.status, 404);
  assert.ok(scans.some((scan) => scan._id === owned._id));

  const deleted = await fetch(`${baseUrl}/api/detection/history/${owned._id}`, {
    method: "DELETE",
    headers: { Cookie: firstCookie },
  });
  assert.equal(deleted.status, 200);
  assert.equal(scans.some((scan) => scan._id === owned._id), false);

  const invalidId = await fetch(`${baseUrl}/api/detection/history/not-an-id`, {
    method: "DELETE",
    headers: { Cookie: firstCookie },
  });
  assert.equal(invalidId.status, 400);
});

test("scam report submission validates input and returns only the report", async () => {
  const invalid = await postJson("/api/reports", {
    scamType: "UNKNOWN",
    description: "Too short.",
  });
  assert.equal(invalid.status, 400);

  const submission = {
    scamType: "CALL",
    phoneNumber: "+91 98765 43210",
    description: "Caller claimed to be police and demanded an immediate transfer.",
    evidenceDetails: "Call received in the afternoon; transaction reference saved separately.",
  };
  const response = await postJson("/api/reports", submission);
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.report.scamType, "CALL");
  assert.equal(body.report.phoneNumber, submission.phoneNumber);
  assert.equal("userId" in body.report, false);
  assert.equal("email" in body.report, false);
  assert.equal(reports.at(-1).userId, "phase-six-user-1");
});

test("users can retrieve only their own submitted reports", async () => {
  const unauthorized = await fetch(`${baseUrl}/api/reports/my-reports`);
  assert.equal(unauthorized.status, 401);
  const unauthenticatedCollection = await fetch(`${baseUrl}/api/reports`);
  assert.equal(unauthenticatedCollection.status, 401);

  const own = await fetch(`${baseUrl}/api/reports/my-reports`, {
    headers: { Cookie: firstCookie },
  });

  test("scam report model contains private, bounded report fields", async () => {
    const ScamReport = (await import("../src/models/ScamReport.js")).default;
    const paths = ScamReport.schema.paths;
    assert.ok(paths.userId);
    assert.ok(paths.scamType);
    assert.ok(paths.phoneNumber);
    assert.ok(paths.description);
    assert.ok(paths.evidenceDetails);
    assert.equal(paths.userId.options.required, true);
    assert.equal(paths.description.options.maxlength, 3000);
    assert.equal(paths.evidenceDetails.options.maxlength, 1500);
  });
  const ownBody = await own.json();
  assert.equal(own.status, 200);
  assert.equal(ownBody.reports.length, 1);
  assert.equal(ownBody.reports[0].description, "Caller claimed to be police and demanded an immediate transfer.");

  const other = await fetch(`${baseUrl}/api/reports/my-reports`, {
    headers: { Cookie: secondCookie },
  });
  const otherBody = await other.json();
  assert.equal(other.status, 200);
  assert.deepEqual(otherBody.reports, []);
});

test("scam report validates phone, description, and evidence lengths", async () => {
  const invalidPhone = await postJson("/api/reports", {
    scamType: "OTHER",
    phoneNumber: "not-a-phone-number",
    description: "This description contains more than twenty characters.",
  });
  const invalidEvidence = await postJson("/api/reports", {
    scamType: "OTHER",
    description: "This description contains more than twenty characters.",
    evidenceDetails: "x".repeat(1501),
  });
  const invalidDescription = await postJson("/api/reports", {
    scamType: "OTHER",
    description: "Short",
  });
  assert.equal(invalidPhone.status, 400);
  assert.equal(invalidEvidence.status, 400);
  assert.equal(invalidDescription.status, 400);
});
