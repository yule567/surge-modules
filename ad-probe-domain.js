// 智能广告嗅探 V9.0：被动记录连接域名与协议，不改变匹配策略。
(function () {
  const KEY = "ad_probe_v9_domains";
  const LIMIT = 300;
  const now = Date.now();
  const req = typeof $request === "undefined" ? null : $request;

  function finish() { $done({ matched: false }); }
  function isIP(host) {
    return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.indexOf(":") >= 0;
  }
  function classify(host) {
    const known = [
      "pagead2.googlesyndication.com",
      "googleads.g.doubleclick.net",
      "ads-img-x.jd.com",
      "ads-video-x.jd.com",
      "dsp-x.jd.com",
      "bdsp-x.jd.com",
      "ad.qq.com",
      "gdt.qq.com"
    ];
    if (known.indexOf(host) >= 0) return { score: 4, label: "已知广告域名候选" };
    if (/(^|[.-])(ads?|adservice|advert|advertising|doubleclick|googlesyndication|pagead|gdt|dsp)([.-]|$)/i.test(host))
      return { score: 3, label: "广告关键词候选" };
    if (/(^|[.-])(promo|promotion|sponsor|marketing|tracking|tracker)([.-]|$)/i.test(host))
      return { score: 1, label: "营销/追踪候选，需核实" };
    return { score: 0, label: "未发现明显广告关键词" };
  }

  try {
    if (!req || !$persistentStore) return finish();
    const host = String(req.hostname || "").toLowerCase().replace(/\.$/, "");
    const protocol = String(req.protocol || "UNKNOWN").toUpperCase();
    if (!host || host.length > 253 || isIP(host) ||
        host === "localhost" || host.endsWith(".local") || host.endsWith(".lan")) return finish();
    if (!/^[a-z0-9.-]+$/.test(host)) return finish();

    let data = { version: 9, domains: [] };
    try {
      const raw = $persistentStore.read(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.domains)) data = parsed;
      }
    } catch (e) {}

    let item = data.domains.find(x => x.host === host);
    let shouldWrite = false;
    const tag = classify(host);
    if (!item) {
      item = { host: host, firstSeen: now, lastSeen: now, samples: 1, protocols: [protocol], score: tag.score, label: tag.label };
      data.domains.push(item);
      shouldWrite = true;
    } else {
      if (!Array.isArray(item.protocols)) item.protocols = [];
      if (item.protocols.indexOf(protocol) < 0) {
        item.protocols.push(protocol);
        shouldWrite = true;
      }
      if (!item.lastSeen || now - item.lastSeen >= 60000) {
        item.lastSeen = now;
        item.samples = (item.samples || 0) + 1;
        shouldWrite = true;
      }
      if (tag.score > (item.score || 0)) {
        item.score = tag.score;
        item.label = tag.label;
        shouldWrite = true;
      }
    }

    if (data.domains.length > LIMIT) {
      data.domains.sort((a, b) => (a.score || 0) - (b.score || 0) || (a.lastSeen || 0) - (b.lastSeen || 0));
      data.domains = data.domains.slice(data.domains.length - LIMIT);
      shouldWrite = true;
    }
    if (shouldWrite) $persistentStore.write(JSON.stringify(data), KEY);
  } catch (e) {
    // 观察脚本出错时仍返回未匹配，绝不改变原连接策略。
  }
  finish();
})();
