// 智能广告嗅探 V9.0 面板：被动域名观察 + V8.1 指定接口线索。
(function () {
  const KEY = "ad_probe_v9_domains";
  let domains = [];
  let legacy = [];
  try {
    const raw = $persistentStore.read(KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && Array.isArray(data.domains)) domains = data.domains;
  } catch (e) {}
  try {
    const raw = $persistentStore.read("ad_probe_v8");
    const data = raw ? JSON.parse(raw) : null;
    if (data && Array.isArray(data.items)) legacy = data.items;
  } catch (e) {}

  const fmt = function (t) {
    if (!t) return "—";
    const d = new Date(t);
    return (d.getMonth() + 1) + "/" + d.getDate() + " " +
      ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  };
  const ranked = domains.slice().sort(function (a, b) {
    return (b.score || 0) - (a.score || 0) || (b.lastSeen || 0) - (a.lastSeen || 0);
  });
  const candidates = ranked.filter(function (x) { return (x.score || 0) > 0; }).slice(0, 15);
  const recent = domains.slice().sort(function (a, b) { return (b.lastSeen || 0) - (a.lastSeen || 0); }).slice(0, 10);
  let lines = ["V9.0 被动观察域名：" + domains.length + " / 最多保留 300 个", "域名候选（关键词启发式，仅供人工核实）"];
  if (candidates.length) {
    candidates.forEach(function (x) {
      lines.push("[" + (x.score >= 3 ? "较可疑" : "待核查") + "] " + x.host +
        " · " + x.label + " · " + (x.protocols || []).join("/") +
        " · 采样 " + (x.samples || 1) + " 次");
    });
  } else {
    lines.push("暂无带广告/营销关键词的域名；这不代表没有广告。");
  }
  lines.push("", "V8.1 指定接口分析线索：" + legacy.length);
  legacy.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0) || (b.n || 0) - (a.n || 0); }).slice(0, 8).forEach(function (x) {
    lines.push("[" + (x.score >= 3 ? "较强" : "待核查") + "] " + x.host + (x.path || "") + " ×" + (x.n || 1) + " · " + (x.tag || ""));
  });
  if (!legacy.length) lines.push("暂无指定接口线索");
  lines.push("", "最近观察");
  recent.forEach(function (x) {
    lines.push(x.host + " · " + (x.protocols || []).join("/") + " · " + fmt(x.lastSeen));
  });
  lines.push("", "说明：V9.0 的 SCRIPT 规则被动记录进入 Surge 规则引擎的连接目标域名与协议；不解密 HTTPS 内容、不记录 IP/URL/请求正文、不上传、不拦截。关键词评分不是广告定论；采样次数经过节流，不等于真实请求总数。");
  $done({ title: "智能广告嗅探 V9.0", content: lines.join("\n"), style: "info" });
})();
