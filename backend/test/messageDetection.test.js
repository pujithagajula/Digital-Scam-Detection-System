import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { createServer } from "node:http";
import { createApp } from "../src/app.js";
import { detectCall } from "../src/services/detection/callDetector.js";
import { detectMessage } from "../src/services/detection/messageDetector.js";
import { detectUrl } from "../src/services/detection/urlDetector.js";

const TEST_SECRET = "message-detection-tests-use-this-secret-32";
const users = new Map();
const scans = [];
let server;
let baseUrl;
let sessionCookie;

function query(value) {
  return {
    select() {
      return this;
    },
    sort() {
      return this;
    },
    limit(count) {
      this.count = count;
      return this;
    },
    lean() {
      return Promise.resolve(Array.isArray(value) ? value.slice(0, this.count) : value);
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
      _id: `message-test-user-${users.size + 1}`,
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
      _id: `scan-${scans.length + 1}`,
      createdAt: new Date(Date.now() + scans.length),
    };
    scans.push(entry);
    return entry;
  },
  find(filter) {
    return query(scans.filter((scan) => scan.userId === filter.userId && scan.scanType === filter.scanType).reverse());
  },
};

async function postJson(path, body, cookie = sessionCookie) {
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
  const app = createApp({
    UserModel: TestUser,
    MessageScanModel: TestMessageScan,
    jwtSecret: TEST_SECRET,
    corsOrigins: ["http://localhost:5173"],
  });
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const response = await postJson("/api/auth/register", {
    name: "Message Tester",
    email: "message-tester@example.com",
    password: "A-strong-test-password",
  }, null);
  assert.equal(response.status, 201);
  sessionCookie = response.headers.get("set-cookie").split(";")[0];
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("classifies required high-risk bank and OTP sample", () => {
  const result = detectMessage("Your bank account will be blocked. Share your OTP immediately.");
  assert.equal(result.riskLevel, "HIGH_RISK");
  assert.ok(result.riskScore >= 60 && result.riskScore <= 100);
  assert.ok(result.detectedKeywords.includes("bank account blocking threat"));
  assert.ok(result.detectedKeywords.includes("OTP / verification code request"));
  assert.ok(result.reasons.length >= 2);
  assert.ok(result.recommendations.length >= 1);
});

test("classifies required high-risk digital-arrest sample", () => {
  const result = detectMessage("You are under digital arrest. Transfer money immediately to avoid police action.");
  assert.equal(result.riskLevel, "HIGH_RISK");
  assert.ok(result.detectedKeywords.includes("digital arrest"));
  assert.ok(result.riskScore <= 100);
});

test("classifies required KYC sample as suspicious", () => {
  const result = detectMessage("Your KYC needs updating. Click this link to verify your account.");
  assert.equal(result.riskLevel, "SUSPICIOUS");
  assert.ok(result.detectedKeywords.includes("KYC update / verification"));
  assert.equal(result.urls.length, 0);
});

test("classifies an ordinary appointment confirmation as safe", () => {
  const result = detectMessage("Your appointment is confirmed for tomorrow at 10 AM.");
  assert.equal(result.riskLevel, "SAFE");
  assert.equal(result.riskScore, 0);
  assert.equal(result.detectedKeywords.length, 0);
  assert.ok(result.recommendations.length > 0);
});

test("classifies suspicious URL structures and leaves a normal URL safe", () => {
  const shortened = detectUrl("https://bit.ly/claim-prize");
  assert.equal(shortened.riskLevel, "SUSPICIOUS");
  assert.ok(shortened.detectedKeywords.includes("shortened URL"));

  const misleading = detectUrl("https://paypal.login-example.com/security");
  assert.equal(misleading.riskLevel, "SUSPICIOUS");
  assert.ok(misleading.detectedKeywords.includes("misleading domain"));

  const ipAddress = detectUrl("http://192.168.1.10/login");
  assert.equal(ipAddress.riskLevel, "SUSPICIOUS");
  assert.ok(ipAddress.detectedKeywords.includes("IP-based URL"));

  const unusual = detectUrl("https://example.com/verify\\account");
  assert.equal(unusual.riskLevel, "SUSPICIOUS");
  assert.ok(unusual.detectedKeywords.includes("unusual URL characters"));

  const normal = detectUrl("https://example.com");
  assert.equal(normal.riskLevel, "SAFE");
  assert.equal(normal.riskScore, 0);
  assert.ok(normal.recommendations.length > 0);
});

test("classifies suspicious call descriptions and a normal delivery call", () => {
  const fakeAuthority = detectCall("The caller said they were from the police and threatened digital arrest.");
  assert.equal(fakeAuthority.riskLevel, "HIGH_RISK");
  assert.ok(fakeAuthority.detectedKeywords.includes("digital arrest threat"));
  assert.ok(fakeAuthority.reasons.length > 0);

  const otp = detectCall("The caller requested my OTP.");
  assert.equal(otp.riskLevel, "HIGH_RISK");
  assert.ok(otp.detectedKeywords.includes("OTP / verification code request"));

  const money = detectCall("The caller demanded an immediate money transfer.");
  assert.equal(money.riskLevel, "HIGH_RISK");
  assert.ok(money.detectedKeywords.includes("urgent money transfer demand"));

  const normal = detectCall("The courier called to confirm delivery this afternoon.");
  assert.equal(normal.riskLevel, "SAFE");
  assert.equal(normal.riskScore, 0);
  assert.ok(normal.recommendations.length > 0);
});

test("detects investment, lottery and payment-demand patterns", () => {
  assert.ok(detectMessage("Guaranteed risk-free investment profits every day.").detectedKeywords.includes("guaranteed investment return"));
  assert.ok(detectMessage("You won a lottery prize; pay a fee immediately to claim it.").detectedKeywords.includes("lottery / prize claim"));
  assert.ok(detectMessage("Pay the processing fee immediately to avoid a penalty.").detectedKeywords.includes("urgent payment demand"));
});

test("extracts links and flags a shortened URL without opening it", () => {
  const result = detectMessage("Check this offer: https://bit.ly/claim-prize.");
  assert.equal(result.urls.length, 1);
  assert.equal(result.urls[0].url, "https://bit.ly/claim-prize");
  assert.equal(result.urls[0].isShortened, true);
  assert.equal(result.urls[0].suspicious, true);
  assert.equal(result.riskLevel, "SUSPICIOUS");
});

test("message scan endpoint requires authentication", async () => {
  const response = await postJson("/api/detection/message", {
    message: "Your appointment is confirmed.",
  }, null);
  assert.equal(response.status, 401);
});

test("URL and call scan endpoints require authentication", async () => {
  const urlResponse = await postJson("/api/detection/url", { url: "https://example.com" }, null);
  const callResponse = await postJson("/api/detection/call", { description: "Delivery confirmed." }, null);
  assert.equal(urlResponse.status, 401);
  assert.equal(callResponse.status, 401);
});

test("URL scan endpoint returns findings and persists no submitted URL", async () => {
  const privateUrl = "https://bit.ly/private-destination";
  const response = await postJson("/api/detection/url", { url: privateUrl });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.scan.riskLevel, "SUSPICIOUS");
  assert.ok(body.scan.riskScore >= 0 && body.scan.riskScore <= 100);
  assert.ok(body.scan.reasons.length > 0);
  assert.ok(body.scan.recommendations.length > 0);
  assert.equal(body.scan.url, privateUrl);
  const saved = scans.at(-1);
  assert.equal(saved.scanType, "URL");
  assert.equal(saved.inputSummary, `URL checked · ${privateUrl.length} characters`);
  assert.equal("url" in saved, false);
  assert.equal(JSON.stringify(saved).includes(privateUrl), false);
});

test("call scan endpoint persists findings without the phone number or description", async () => {
  const privatePhone = "+91 98765 43210";
  const privateDescription = "The caller threatened digital arrest.";
  const response = await postJson("/api/detection/call", {
    phoneNumber: privatePhone,
    description: privateDescription,
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.scan.riskLevel, "HIGH_RISK");
  assert.ok(body.scan.riskScore >= 0 && body.scan.riskScore <= 100);
  assert.ok(body.scan.reasons.length > 0);
  assert.ok(body.scan.recommendations.length > 0);
  const saved = scans.at(-1);
  assert.equal(saved.scanType, "CALL");
  assert.equal(saved.inputSummary, `Call checked · ${privateDescription.length} characters`);
  assert.equal("phoneNumber" in saved, false);
  assert.equal("description" in saved, false);
  assert.equal(JSON.stringify(saved).includes(privatePhone), false);
  assert.equal(JSON.stringify(saved).includes(privateDescription), false);
});

test("URL and call scan endpoints validate lengths and optional phone numbers", async () => {
  const emptyUrl = await postJson("/api/detection/url", { url: " " });
  const longUrl = await postJson("/api/detection/url", { url: `https://${"a".repeat(2048)}` });
  const emptyDescription = await postJson("/api/detection/call", { description: " " });
  const badPhone = await postJson("/api/detection/call", {
    phoneNumber: "not a phone",
    description: "Delivery was confirmed.",
  });
  const longDescription = await postJson("/api/detection/call", {
    description: "x".repeat(5001),
  });
  assert.equal(emptyUrl.status, 400);
  assert.equal(longUrl.status, 400);
  assert.equal(emptyDescription.status, 400);
  assert.equal(badPhone.status, 400);
  assert.equal(longDescription.status, 400);
});

test("message scan endpoint returns score and persists no message or URL", async () => {
  const original = "Your account will be blocked. Share your OTP at https://bit.ly/private-test";
  const response = await postJson("/api/detection/message", { message: original });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.scan.riskLevel, "HIGH_RISK");
  assert.ok(body.scan.riskScore >= 60 && body.scan.riskScore <= 100);
  assert.equal(body.scan.urls[0].url, "https://bit.ly/private-test");
  const saved = scans.at(-1);
  assert.equal(saved.inputSummary, `Message checked · ${original.length} characters`);
  assert.equal(saved.inputLength, original.length);
  assert.equal("message" in saved, false);
  assert.equal("urls" in saved, false);
  assert.equal(JSON.stringify(saved).includes("private-test"), false);
});

test("message scan validates empty and oversized inputs", async () => {
  const empty = await postJson("/api/detection/message", { message: "  " });
  assert.equal(empty.status, 400);
  const oversized = await postJson("/api/detection/message", { message: "x".repeat(5001) });
  assert.equal(oversized.status, 400);
});

test("message scan history is authenticated and returns summaries only", async () => {
  const response = await fetch(`${baseUrl}/api/detection/message/history?limit=5`, {
    headers: { Cookie: sessionCookie },
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.ok(body.scans.length > 0);
  assert.equal("message" in body.scans[0], false);
  assert.equal("urls" in body.scans[0], false);
  assert.ok(body.scans[0].riskLevel);
});

test("message history validates its limit", async () => {
  const response = await fetch(`${baseUrl}/api/detection/message/history?limit=100`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(response.status, 400);
});

test("message scan model stores only summaries and structured findings", async () => {
  const MessageScan = (await import("../src/models/MessageScan.js")).default;
  const paths = MessageScan.schema.paths;
  assert.equal(paths.message, undefined);
  assert.equal(paths.urls, undefined);
  assert.ok(paths.inputSummary);
  assert.ok(paths.riskScore);
  assert.ok(paths.userId);
  assert.deepEqual(paths.scanType.enumValues, ["MESSAGE", "URL", "CALL"]);
});

test("message scan history is scoped to the authenticated user", async () => {
  const secondAccount = await postJson("/api/auth/register", {
    name: "Second Tester",
    email: "second-tester@example.com",
    password: "A-strong-test-password",
  }, null);
  const secondCookie = secondAccount.headers.get("set-cookie").split(";")[0];
  const response = await fetch(`${baseUrl}/api/detection/message/history`, {
    headers: { Cookie: secondCookie },
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(body.scans, []);
});
