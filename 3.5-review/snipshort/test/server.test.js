const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp, isExpired } = require("../server");

let server;
let base;

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

function createLink(body) {
  return fetch(`${base}/links`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("POST /links creates a link and returns its code", async () => {
  const res = await createLink({ url: "https://example.com/a" });
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.url, "https://example.com/a");
  assert.match(body.code, /^[0-9a-f]{8}$/);
});

test("GET /:code redirects to the stored url", async () => {
  const { code } = await (await createLink({ url: "https://example.com/b" })).json();
  const res = await fetch(`${base}/${code}`, { redirect: "manual" });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), "https://example.com/b");
});

test("GET /:code with an unknown code returns 404", async () => {
  const res = await fetch(`${base}/doesnotexist`, { redirect: "manual" });
  assert.equal(res.status, 404);
});

test("POST /links without url returns 400", async () => {
  const res = await createLink({});
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: "url is required" });
});

async function withServer(options, fn) {
  const srv = createApp(options).listen(0);
  await new Promise((resolve) => srv.once("listening", resolve));
  try {
    await fn(`http://127.0.0.1:${srv.address().port}`);
  } finally {
    srv.close();
  }
}

function post(baseUrl, body) {
  return fetch(`${baseUrl}/links`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("a colliding generated code is regenerated, not overwritten", async () => {
  const codes = ["aaaa1111", "aaaa1111", "bbbb2222"];
  await withServer({ generateCode: () => codes.shift() }, async (b) => {
    const first = await (await post(b, { url: "https://example.com/first" })).json();
    const second = await (await post(b, { url: "https://example.com/second" })).json();
    assert.equal(first.code, "aaaa1111");
    assert.equal(second.code, "bbbb2222");
    const res1 = await fetch(`${b}/aaaa1111`, { redirect: "manual" });
    assert.equal(res1.headers.get("location"), "https://example.com/first");
    const res2 = await fetch(`${b}/bbbb2222`, { redirect: "manual" });
    assert.equal(res2.headers.get("location"), "https://example.com/second");
  });
});

test("isExpired: live before expiresAt, expired at and after it, never when null", () => {
  const expiresAt = "2026-01-08T12:00:00.000Z";
  const at = (ms) => new Date(Date.parse(expiresAt) + ms);
  assert.equal(isExpired({ expiresAt }, at(-1)), false);
  assert.equal(isExpired({ expiresAt }, at(0)), true);
  assert.equal(isExpired({ expiresAt }, at(1)), true);
  assert.equal(isExpired({ expiresAt: null }, new Date("9999-01-01T00:00:00Z")), false);
});

const CREATED = new Date("2026-01-01T00:00:00.000Z");

async function withStore(fn) {
  let generated = 0;
  const app = createApp({
    now: () => CREATED,
    generateCode: () => `code${++generated}`,
  });
  const srv = app.listen(0);
  await new Promise((resolve) => srv.once("listening", resolve));
  try {
    await fn(`http://127.0.0.1:${srv.address().port}`, app.locals.links, () => generated);
  } finally {
    srv.close();
  }
}

const TTL_ERROR = { error: "ttlDays must be an integer from 1 to 365" };

for (const ttlDays of [0, 366, 1.5, "7", true, -1]) {
  test(`POST /links rejects ttlDays ${JSON.stringify(ttlDays)} and stores nothing`, async () => {
    await withStore(async (b, links, generatedCount) => {
      const res = await post(b, { url: "https://example.com", ttlDays });
      assert.equal(res.status, 400);
      assert.deepEqual(await res.json(), TTL_ERROR);
      assert.equal(links.size, 0);
      assert.equal(generatedCount(), 0);
    });
  });
}

for (const [ttlDays, expected] of [
  [1, "2026-01-02T00:00:00.000Z"],
  [365, "2027-01-01T00:00:00.000Z"],
]) {
  test(`POST /links with ttlDays ${ttlDays} stores expiresAt = createdAt + ${ttlDays} × 24h`, async () => {
    await withStore(async (b, links) => {
      const res = await post(b, { url: "https://example.com", ttlDays });
      assert.equal(res.status, 201);
      assert.deepEqual(Object.keys(await res.json()).sort(), ["code", "url"]);
      assert.deepEqual(links.get("code1"), {
        url: "https://example.com",
        createdAt: CREATED.toISOString(),
        expiresAt: expected,
      });
    });
  });
}

for (const body of [{ url: "https://example.com" }, { url: "https://example.com", ttlDays: null }]) {
  test(`POST /links ${JSON.stringify(body)} stores expiresAt null`, async () => {
    await withStore(async (b, links) => {
      assert.equal((await post(b, body)).status, 201);
      assert.equal(links.get("code1").expiresAt, null);
    });
  });
}

test("POST /links returns the url error when url and ttlDays are both invalid", async () => {
  await withStore(async (b, links) => {
    const res = await post(b, { ttlDays: 0 });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: "url is required" });
    assert.equal(links.size, 0);
  });
});


async function withClock(fn) {
  let current = CREATED;
  const srv = createApp({ now: () => current, generateCode: () => "exp00001" }).listen(0);
  await new Promise((resolve) => srv.once("listening", resolve));
  const b = `http://127.0.0.1:${srv.address().port}`;
  try {
    await fn(b, (date) => { current = date; });
  } finally {
    srv.close();
  }
}

const EXPIRES_AT = Date.parse("2026-01-08T00:00:00.000Z"); // CREATED + 7 days

for (const [offset, status] of [[-1, 302], [0, 410], [1, 410]]) {
  test(`GET /:code at expiresAt ${offset >= 0 ? "+" : ""}${offset}ms returns ${status}`, async () => {
    await withClock(async (b, setNow) => {
      await post(b, { url: "https://example.com/t", ttlDays: 7 });
      setNow(new Date(EXPIRES_AT + offset));
      const res = await fetch(`${b}/exp00001`, { redirect: "manual" });
      assert.equal(res.status, status);
      if (status === 302) assert.equal(res.headers.get("location"), "https://example.com/t");
    });
  });
}

test("GET /:code for a link without TTL still redirects far in the future", async () => {
  await withClock(async (b, setNow) => {
    await post(b, { url: "https://example.com/forever" });
    setNow(new Date("9000-01-01T00:00:00.000Z"));
    const res = await fetch(`${b}/exp00001`, { redirect: "manual" });
    assert.equal(res.status, 302);
  });
});

test("GET /:code keeps returning 410 for an expired link on repeat requests", async () => {
  await withClock(async (b, setNow) => {
    await post(b, { url: "https://example.com/t", ttlDays: 1 });
    setNow(new Date("2027-01-01T00:00:00.000Z"));
    for (let i = 0; i < 2; i++) {
      const res = await fetch(`${b}/exp00001`, { redirect: "manual" });
      assert.equal(res.status, 410);
    }
  });
});
