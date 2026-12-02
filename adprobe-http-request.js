(function () {
  var KEY = "adprobe_clean_http_v1";
  var r = $request || {};
  var u = String(r.url || "");
  var m = u.match(/^https?:\\/\\/([^/:?#]+)/i);
  if (!m) { $done({}); return; }
  var host = m[1].toLowerCase();
  var path = u.replace(/^https?:\\/\\/[^/]+/i, "").split("?")[0].slice(0, 180);
  var db = { hosts: [] };
  try { var raw = $persistentStore.read(KEY); if (raw) db = JSON.parse(raw); } catch (e) {}
  var x = null;
  for (var i = 0; i < db.hosts.length; i++) if (db.hosts[i].host === host) x = db.hosts[i];
  if (!x) { x = { host: host, requests: 0, responses: 0, paths: [], methods: [], evidence: [], score: 0 }; db.hosts.push(x); }
  x.requests++;
  x.lastSeen = Date.now();
  var method = String(r.method || "GET");
  if (x.methods.indexOf(method) < 0) x.methods.push(method);
  if (path && x.paths.indexOf(path) < 0) x.paths.push(path);
  if (x.paths.length > 15) x.paths.shift();
  x.pending = x.pending || {};
  if (r.id) x.pending[String(r.id)] = { path: path, method: method };
  if (db.hosts.length > 250) db.hosts.shift();
  $persistentStore.write(JSON.stringify(db), KEY);
  $done({});
})();