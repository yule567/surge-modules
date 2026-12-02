(function () {
  var KEY = "adprobe_clean_domains_v1";
  var now = Date.now();
  var r = $request || {};
  var host = String(r.hostname || "").toLowerCase();
  if (!host) { $done({ matched: false }); return; }
  var proto = String(r.protocol || "UNKNOWN").toUpperCase();
  var port = Number(r.destPort) || 0;
  var db = { domains: [] };
  try {
    var raw = $persistentStore.read(KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.domains) db = parsed;
    }
  } catch (e) {}
  var item = null;
  for (var i = 0; i < db.domains.length; i++) {
    if (db.domains[i].host === host) { item = db.domains[i]; break; }
  }
  if (!item) {
    item = { host: host, firstSeen: now, lastSeen: now, count: 0, protocols: [], ports: [] };
    db.domains.push(item);
  }
  item.count += 1;
  item.lastSeen = now;
  if (item.protocols.indexOf(proto) < 0) item.protocols.push(proto);
  if (port && item.ports.indexOf(port) < 0) item.ports.push(port);
  if (db.domains.length > 400) {
    db.domains.sort(function (a, b) { return a.lastSeen - b.lastSeen; });
    db.domains = db.domains.slice(db.domains.length - 400);
  }
  // Persist every hit: reliability first; bounded to 400 records.
  $persistentStore.write(JSON.stringify(db), KEY);
  $done({ matched: false });
})();