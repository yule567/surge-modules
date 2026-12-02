// 智能广告嗅探 V9.1：全量连接元数据采集。仅观察，不改变策略。
(function () {
  const KEY = "ad_probe_v9_domains";
  const LIMIT = 500;
  const now = Date.now();
  const req = typeof $request === "undefined" ? {} : $request;

  function finish() { $done({ matched: false }); }
  function clean(s, max) {
    return String(s || "").replace(/[\r\n\t]/g, " ").slice(0, max);
  }
  function classify(host) {
    // 分类只用于排序和人工复核，不参与采集过滤。
    if (/(^|[.-])(ads?|adservice|advert|advertising|doubleclick|googlesyndication|pagead|gdt|dsp)([.-]|$)/i.test(host))
      return { category: "广告候选", confidence: "中", reason: "域名包含广告相关标识，需核对实际用途" };
    if (/(^|[.-])(promo|promotion|sponsor|marketing|tracking|tracker|analytics)([.-]|$)/i.test(host))
      return { category: "营销/追踪候选", confidence: "低", reason: "域名包含营销或统计相关标识，可能属于正常分析服务" };
    return { category: "未知/待分析", confidence: "未定", reason: "仅凭连接元数据无法确定用途" };
  }

  try {
    const host = clean(req.hostname, 253).toLowerCase().replace(/\.$/, "");
    const protocol = clean(req.protocol || "UNKNOWN", 16).toUpperCase();
    const port = Number(req.destPort) || 0;
    if (!host) return finish();

    let data = { version: 91, domains: [] };
    try {
      const raw = $persistentStore.read(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.domains)) data = parsed;
      }
    } catch (e) {}

    let item = data.domains.find(x => x.host === host);
    let changed = false;
    const c = classify(host);
    if (!item) {
      item = {
        host: host, firstSeen: now, lastSeen: now, samples: 1,
        protocols: [protocol], ports: port ? [port] : [],
        category: c.category, confidence: c.confidence, reason: c.reason
      };
      data.domains.push(item);
      changed = true;
    } else {
      if (!Array.isArray(item.protocols)) item.protocols = [];
      if (item.protocols.indexOf(protocol) < 0) { item.protocols.push(protocol); changed = true; }
      if (!Array.isArray(item.ports)) item.ports = [];
      if (port && item.ports.indexOf(port) < 0) { item.ports.push(port); changed = true; }
      if (!item.lastSeen || now - item.lastSeen >= 60000) {
        item.lastSeen = now;
        item.samples = (item.samples || 1) + 1;
        changed = true;
      }
      // 分类随域名变化，但不影响是否记录。
      if (item.category !== c.category) {
        item.category = c.category; item.confidence = c.confidence; item.reason = c.reason;
        changed = true;
      }
    }

    if (data.domains.length > LIMIT) {
      data.domains.sort((a, b) => (a.lastSeen || 0) - (b.lastSeen || 0));
      data.domains = data.domains.slice(data.domains.length - LIMIT);
      changed = true;
    }
    if (changed) $persistentStore.write(JSON.stringify(data), KEY);
  } catch (e) {
    // 观察失败不改变原连接的规则决策。
  }
  finish();
})();
