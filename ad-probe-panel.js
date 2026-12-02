// V11.1 unified panel: show connection observations AND HTTP deep-analysis records.
(function(){
  let behavior={domains:[]},http={hosts:[]};
  try{const s=$persistentStore.read("ad_probe_v10_behavior");if(s){const d=JSON.parse(s);if(d&&Array.isArray(d.domains))behavior=d;}}catch(e){}
  try{const s=$persistentStore.read("ad_probe_v11_http");if(s){const d=JSON.parse(s);if(d&&Array.isArray(d.hosts))http=d;}}catch(e){}
  const rank={"异常高频/突发行为":0,"高频或多协议行为":1,"存在行为特征":2,"样本不足":3,"普通连接行为（暂未见明显异常）":4};
  const domains=behavior.domains.slice().sort((a,b)=>(rank[a.behavior]??9)-(rank[b.behavior]??9)||(b.total||0)-(a.total||0));
  const hosts=http.hosts.slice().sort((a,b)=>(b.score||0)-(a.score||0)||(b.responses||0)-(a.responses||0));
  const lines=["连接域名观察："+domains.length+" 个（最多保留 500 个）","一、连接层域名记录"];
  domains.slice(0,35).forEach(x=>lines.push("["+ (x.behavior||"样本不足") +"] "+x.host+" · 命中 "+(x.total||0)+" · 峰值/分钟 "+(x.peakPerMinute||0)+" · "+(x.protocols||[]).join("/")+" · "+(x.evidence||[]).join("；")));
  if(!domains.length)lines.push("连接层数据库为空：请检查 Rule 模式、模块启用及 SCRIPT 规则是否执行。");
  lines.push("","二、HTTP 请求/响应深度分析："+hosts.length+" 个域名");
  hosts.slice(0,25).forEach(x=>lines.push("["+x.label+"] "+x.host+" · 请求 "+(x.requests||0)+" / 响应 "+(x.responses||0)+" · 证据分 "+(x.score||0)+" · "+(x.signals||[]).slice(-4).join("；")));
  if(!hosts.length)lines.push("暂无 HTTP 深度分析记录。HTTPS 需对应域名已启用 MITM；普通 HTTP 可由 HTTP 引擎处理。");
  lines.push("","说明：连接层记录来自 type=rule 的 $request.hostname；HTTP 深度分析来自 HTTP 引擎。未解密 HTTPS 不会提供完整 URL、请求头或正文。Direct/Global、规则前置拒绝及未经过规则引擎的流量不在连接层采集范围。");
  $done({title:"智能广告嗅探 V11.1",content:lines.join("\n"),style:"info"});
})();