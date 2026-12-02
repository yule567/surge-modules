// 智能广告嗅探 V9.1 面板：全量域名清单与候选分类。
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
  const order = { "广告候选": 0, "营销/追踪候选": 1, "未知/待分析": 2 };
  const ranked = domains.slice().sort(function (a, b) {
    return (order[a.category] === undefined ? 9 : order[a.category]) -
      (order[b.category] === undefined ? 9 : order[b.category]) ||
      (b.lastSeen || 0) - (a.lastSeen || 0);
  });
  const lines = [
    "已观察域名：" + domains.length + " / 最多保留 500 个",
    "全量域名分类（关键词只影响分类，不影响采集）"
  ];
  ranked.slice(0, 35).forEach(function (x) {
    lines.push("[" + (x.category || "未知/待分析") + "] " + x.host +
      " · " + (x.protocols || []).join("/") +
      " · 端口 " + ((x.ports || []).join("/") || "未知") +
      " · 采样 " + (x.samples || 1) + " 次 · " + fmt(x.lastSeen));
  });
  if (!ranked.length) lines.push("暂无数据；请确认 Rule 模式、模块启用且流量经过规则列表。");
  lines.push("", "V8.1 指定接口线索：" + legacy.length);
  legacy.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0) || (b.n || 0) - (a.n || 0); }).slice(0, 6).forEach(function (x) {
    lines.push("[" + (x.score >= 3 ? "较强候选" : "待核查") + "] " + x.host + (x.path || "") + " ×" + (x.n || 1));
  });
  if (!legacy.length) lines.push("暂无指定接口线索");
  lines.push("", "边界：此处是经过 SCRIPT 规则时可见的连接元数据观察，不是解密所有请求内容。未解密 HTTPS 通常看不到完整 URL、请求头和正文；规则前置拒绝、Direct/Global 模式及未经过规则引擎的流量不会被此脚本记录。分类仅供人工复核，不自动拦截、不上传。");
  $done({ title: "智能广告嗅探 V9.1", content: lines.join("\n"), style: "info" });
})();
