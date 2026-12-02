(function () {
  var KEY = "adprobe_clean_http_v1";
  var r = $request || {}, s = $response || {};
  var u = String(r.url || "");
  var m = u.match(/^https?:\\/\\/([^/:?#]+)/i);
  if (!m) { $done({}); return; }
  var host = m[1].toLowerCase();
  var db = { hosts: [] };
  try { var raw = $persistentStore.read(KEY); if (raw) db = JSON.parse(raw); } catch (e) {}
  var x = null;
  for (var i = 0; i < db.hosts.length; i++) if (db.hosts[i].host === host) x = db.hosts[i];
  if (!x) { x = { host: host, requests: 0, responses: 0, paths: [], methods: [], evidence: [], score: 0 }; db.hosts.push(x); }
  x.responses++;
  x.status = Number(s.status) || 0;
  var body = typeof s.body === "string" ? s.body : "";
  var obj = null;
  try { if (body) obj = JSON.parse(body); } catch (e) {}
  var found = [];
  function scan(v, depth) {
    if (!v || depth > 5) return;
    if (Object.prototype.toString.call(v) === "[object Array]") {
      for (var j = 0; j < Math.min(v.length, 30); j++) scan(v[j], depth + 1);
    } else if (typeof v === "object") {
      var keys = Object.keys(v);
      for (var k = 0; k < Math.min(keys.length, 80); k++) {
        var key = keys[k], val = v[key], low = key.toLowerCase();
        if (/(is_ad|isad|is_sponsored|sponsored|ad_info|ad_list|ad_items|adunit|ad_slot|creative_id|impression_id)/i.test(low) &&
            (val === true || (typeof val === "number" && val > 0) || (typeof val === "string" && val.length > 0))) {
          found.push("响应 JSON 出现广告字段：" + key);
        }
        scan(val, depth + 1);
      }
    }
  }
  if (obj) scan(obj, 0);
  var path = u.replace(/^https?:\\/\\/[^/]+/i, "").split("?")[0];
  if (/(impression|ad.?click|ad.?track|advert|sponsor|promotion)/i.test(path)) found.push("请求路径疑似广告曝光/点击/推广接口");
  for (var n = 0; n < found.length; n++) if (x.evidence.indexOf(found[n]) < 0) x.evidence.push(found[n]);
  if (x.evidence.length > 20) x.evidence = x.evidence.slice(-20);
  x.score = 0;
  for (var q = 0; q < x.evidence.length; q++) {
    if (x.evidence[q].indexOf("响应 JSON") === 0) x.score += 4;
    else x.score += 2;
  }
  x.label = x.score >= 4 ? "存在广告内容证据" : x.score >= 2 ? "广告接口候选" : x.responses >= 5 ? "已观察，暂无明确广告证据" : "样本不足";
  $persistentStore.write(JSON.stringify(db), KEY);
  $done({});
})();