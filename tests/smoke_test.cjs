const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const configContext = { window: {} };
vm.runInNewContext(read("config.js"), configContext, { filename: "config.js" });
const config = configContext.window.SERVER_CONFIG;
assert.ok(config && typeof config === "object", "SERVER_CONFIG must be defined");

const servers = Array.isArray(config.servers) && config.servers.length
  ? config.servers
  : [config];
assert.ok(servers.length > 0, "At least one server must be configured");
for (const server of servers) {
  assert.equal(typeof server.ip, "string", "Every server needs a hostname or IP");
  assert.ok(server.ip.trim(), "Server address must not be empty");
  assert.ok(Number.isInteger(Number(server.port)), "Server port must be an integer");
  assert.ok(Number(server.port) >= 1 && Number(server.port) <= 65535, "Server port must be valid");
}

const html = read("index.html");
const js = read("script.js");
const requiredIds = [...new Set([...js.matchAll(/\$\("([^"]+)"\)/g)].map((match) => match[1]))];
const dynamicallyCreatedIds = new Set(["map-overlay"]);
const missingIds = requiredIds.filter((id) =>
  !dynamicallyCreatedIds.has(id) && !html.includes(`id="${id}"`)
);
assert.deepEqual(missingIds, [], "Every script DOM id must exist in index.html");

const schema = JSON.parse(read("config.schema.json"));
assert.equal(schema.type, "object", "Configuration schema must describe an object");
assert.ok(schema.properties.servers, "Schema must describe multiple servers");
assert.ok(schema.properties.branding, "Schema must describe branding");
assert.ok(schema.properties.sections, "Schema must describe section visibility");
assert.ok(html.includes('id="language-toggle"'), "Language toggle must exist");
assert.ok(html.includes('id="map-search"'), "Map search control must exist");
assert.ok(html.includes('id="map-go-coordinates"'), "Map coordinate navigation must exist");
assert.ok(js.includes("function setupServerProfile"), "Server profile renderer must exist");
assert.ok(js.includes("function setupLanguage"), "Language switching must exist");
assert.ok(schema.properties.statusProvider, "Schema must describe status providers");
assert.ok(schema.properties.rustServersId, "Schema must describe Rust-Servers IDs");
assert.ok(schema.properties.gameMonitoringId, "Schema must describe GAMEMONITORING IDs");
assert.ok(schema.properties.serverProfile, "Schema must describe server profile settings");
assert.ok(schema.$defs.server.properties.profile, "Schema must allow per-server profile settings");
assert.ok(schema.properties.sectionOrder.items.enum.includes("profile"), "Schema must allow profile section ordering");
assert.ok(schema.$defs.server.properties.gameMonitoringId, "Server schema must allow a per-server GAMEMONITORING ID");
for (const idKey of ["gameMonitoringId", "rustServersId"]) {
  const pattern = new RegExp(schema.properties[idKey].pattern);
  assert.ok(pattern.test("6572124"), `${idKey} schema must accept numeric IDs`);
  assert.ok(!pattern.test("not-a-number"), `${idKey} schema must reject non-numeric IDs`);
}
for (const idKey of ["gameMonitoringId", "rustServersId"]) {
  const pattern = new RegExp(schema.$defs.server.properties[idKey].pattern);
  assert.ok(pattern.test("6572124"), `per-server ${idKey} schema must accept numeric IDs`);
  assert.ok(!pattern.test("not-a-number"), `per-server ${idKey} schema must reject non-numeric IDs`);
}
assert.ok(schema.$defs.server.properties.rustServersId, "Server schema must allow a per-server Rust-Servers ID");
if (config.statusProvider !== undefined) {
  assert.ok(["gamemonitoring", "rust-servers", "serverstats"].includes(config.statusProvider), "Configured status provider must be supported");
}
if (config.gameMonitoringId !== undefined) {
  assert.match(String(config.gameMonitoringId), /^\d+$/, "GAMEMONITORING ID must be numeric");
}
if (config.rustServersId !== undefined) {
  assert.match(String(config.rustServersId), /^\d+$/, "Rust-Servers ID must be numeric");
}

const serviceWorker = read("sw.js");
const cachedFiles = [...serviceWorker.matchAll(/["']\.\/([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((file) => file !== "");
for (const file of cachedFiles) {
  assert.ok(fs.existsSync(path.join(root, file)), `Service worker asset is missing: ${file}`);
}

console.log("Rust Server Page smoke tests passed.");
console.log(`Validated ${servers.length} server(s), ${requiredIds.length} DOM ids and ${cachedFiles.length} offline assets.`);
