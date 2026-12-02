// 智能广告嗅探 V9.2 面板：全量域名清单与中性分类。
(function () {
  const KEY = "ad_probe_v9_domains";
  let domains = [];
  try {
    const raw = $persistentStore.read(KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && Array.isArray(data.domains)) domains = data.domains;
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
  ranked.slice(0, 45).forEach(function (x) {
    lines.push("[" + (x.category || "未知/待分析") + "] " + x.host +
      " · " + (x.protocols || []).join("/") +
      " · 端口 " + ((x.ports || []).join("/") || "未知") +
      " · 采样 " + (x.samples || 1) + " 次 · " + fmt(x.lastSeen));
  });
  if (!ranked.length) lines.push("暂无数据；请确认 Rule 模式、模块启用且流量经过规则列表。");
  lines.push("", "说明：只观察连接元数据，不解密 HTTPS 正文、不记录 IP/完整 URL、不上传、不拦截。未解密 HTTPS 通常看不到完整 URL、请求头和正文；Direct/Global 模式、规则前置拒绝及未经过规则引擎的流量不会被此脚本记录。分类仅供人工复核。");
  $done({ title: "智能广告嗅探 V9.2", content: lines.join("\n"), style: "info" });
})();
