(function(){
 var K="adprobe_evidence_v2",a={domains:[]},b={hosts:[]},now=Date.now();
 function read(k,f){try{var x=JSON.parse($persistentStore.read(k)||"null");return x||f;}catch(e){return f;}}
 a=read("adprobe_clean_domains_v1",a);b=read(K,b);
 var ds=(a.domains||[]).filter(function(x){return now-x.lastSeen<86400000;}),hs=(b.hosts||[]).filter(function(x){return now-x.lastSeen<86400000;});
 var weights={flag:3,payload:3,creative:3,material:4,tracking:4,endpoint:1,vast:6};
 var names={flag:"明确广告标记",payload:"非空广告结构",creative:"素材ID与广告位ID共现",material:"广告素材URL与标识共现",tracking:"曝光/点击事件与广告标识共现",endpoint:"广告事件接口路径",vast:"VAST广告响应"};
 var rows=hs.map(function(x){var s=x.signals||{},keys=Object.keys(weights).filter(function(k){return s[k]>0;}),score=keys.reduce(function(n,k){return n+weights[k];},0);
 // Correlated creative/material evidence is not counted twice.
 if(s.creative&&s.material)score-=weights.creative;
 var tracking=!!s.tracking,high=!!s.vast||!!s.material||(!!s.flag&&!!s.payload)||((!!s.creative||!!s.payload)&&tracking);
 return {host:x.host,score:score,category:high?"高可疑广告":tracking?"疑似广告追踪":score>0?"可疑广告接口":x.parsed>0?"已解析，无明确广告证据":"正文不可判定",evidence:keys.map(function(k){return names[k]+"×"+s[k];}),count:x.count,parsed:x.parsed};});
 rows.sort(function(a,b){return b.score-a.score||b.count-a.count;});
 var suspicious=rows.filter(function(x){return x.score>0;}),high=suspicious.filter(function(x){return x.category==="高可疑广告";}).length;
 var lines=["近24小时 · 连接域名 "+ds.length+" · HTTP响应域名 "+rows.length,"高可疑 "+high+" · 全部候选 "+suspicious.length,"","【可疑广告域名】"];
 suspicious.slice(0,20).forEach(function(x){lines.push("["+x.category+"] "+x.host+" · "+x.score+"分\n"+x.evidence.join("；"));});
 if(!suspicious.length)lines.push("暂无广告内容证据（不代表没有广告）");
 lines.push("","【分析覆盖】");
 rows.filter(function(x){return !x.score;}).slice(0,8).forEach(function(x){lines.push(x.host+" · "+x.category+" · 响应"+x.count+"/JSON"+x.parsed);});
 var seen={};rows.forEach(function(x){seen[x.host]=true;});
 var opaque=ds.filter(function(x){return !seen[x.host];});
 lines.push("仅连接观察、无响应分析："+opaque.length+"个域名");
 opaque.sort(function(a,b){return b.lastSeen-a.lastSeen;}).slice(0,8).forEach(function(x){lines.push(x.host+" · "+x.count+"次");});
 lines.push("","评分不是概率；不自动封锁。HTTPS需已启用MITM；不保存正文，不上传。");
 $done({title:"广告请求分析 · 证据版",content:lines.join("\n"),style:"info"});
})();