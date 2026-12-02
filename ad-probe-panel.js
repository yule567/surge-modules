// 智能广告嗅探 V9.0 面板：展示被动域名观察结果。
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
  const ranked = domains.slice().sort(function (a, b) {
    return (b.score || 0) - (a.score || 0) || (b.lastSeen || 0) - (a.lastSeen || 0);
  });
  const candidates = ranked.filter(function (x) { return (x.score || 0) > 0; }).slice(0, 15);
  const recent = domains.slice().sort(function (a, b) { return (b.lastSeen || 0) - (a.lastSeen || 0); }).slice(0, 10);
  let lines = ["观察域名：" + domains.length + " / 最多保留 300 个", "候选域名（仅关键词启发式，不能单凭域名定性）"];
  if (candidates.length) {
    candidates.forEach(function (x) {
      lines.push("[" + (x.score >= 3 ? "较可疑" : "待核查") + "] " + x.host +
        " · " + x.label + " · " + (x.protocols || []).join("/") +
        " · 采样 " + (x.samples || 1) + " 次");
    });
  } else {
    lines.push("暂无带广告/营销关键词的域名；这不代表没有广告。");
  }
  lines.push("", "最近观察");
  recent.forEach(function (x) {
    lines.push(x.host + " · " + (x.protocols || []).join("/") + " · " + fmt(x.lastSeen));
  });
  lines.push("", "说明：本模块通过 SCRIPT 规则被动记录连接目标域名和协议；不解密 HTTPS 内容、不记录 IP/URL/请求正文、不上传、不拦截。采样次数经过节流，不等于真实请求总数。");
  $done({ title: "智能广告嗅探 V9.0", content: lines.join("\n"), style: "info" });
})();
