// Evidence classifier: no domain-name keyword gate, no raw bodies retained.
(function(){
 var K="adprobe_request_v4",r=$request||{},s=$request||{},u=String(r.url||""),m=/^https?:\/\/([^/:?#]+)/i.exec(u);
 try{
 if(!m)return;
 var h=m[1].toLowerCase(),p=u.replace(/^https?:\/\/[^/]+/i,"").split(/[?#]/)[0],now=Date.now();
 if(["openai.com","chatgpt.com","oaistatic.com","oaiusercontent.com","oaistatsig.com","openaimerge.com","ai.com","intercom.io","intercomcdn.com","ct.sendgrid.net","workos.com","workoscdn.com","workos.imgix.net","challenges.cloudflare.com","humb.apple.com","register.appattest.apple.com","js.stripe.com","o207216.ingest.sentry.io","o33249.ingest.sentry.io","rum.browser-intake-datadoghq.com","alipay.com","jdpay.com"].some(function(d){return h===d||h.endsWith("."+d);}))return;
 var db={hosts:[]};try{var z=JSON.parse($persistentStore.read(K)||"null");if(z&&Array.isArray(z.hosts))db=z;}catch(e){}
 db.hosts=db.hosts.filter(function(x){return now-x.lastSeen<86400000;});
 var x=db.hosts.find(function(v){return v.host===h;});
 if(!x){x={host:h,count:0,parsed:0,signals:{},lastSeen:now};db.hosts.push(x);}
 x.count++;x.lastSeen=now;
 var evidence={},body=typeof s.body==="string"?s.body:"",obj=null,budget=2500;
 function mark(k){evidence[k]=true;}
 function active(v){return v===true||v===1||v==="1"||v==="true";}
 function nonempty(v){return v!==null&&typeof v==="object"&&Object.keys(v).length>0;}
 function ident(v){return typeof v==="string"&&v.trim().length>0&&v!=="0"&&v!=="false"||typeof v==="number"&&v>0;}
 function scan(v,depth){
 if(!v||typeof v!=="object"||depth>9||budget<=0)return;
 var keys=Object.keys(v).slice(0,100),creative=false,placement=false,media=false,event=false;
 for(var i=0;i<keys.length&&budget>0;i++){budget--;var k=keys[i],a=v[k],q=k.toLowerCase().replace(/[_-]/g,"");
 if(/^(isad|isads|issponsored)$/.test(q)&&active(a))mark("flag");
 if(/^(adlist|aditems|adinfo|admaterial|splashad|sponsoreditems)$/.test(q)&&nonempty(a))mark("payload");
 if(/^(creativeid|adid)$/.test(q)&&ident(a))creative=true;
 if(/^(adslot|adslotid|adunit|adunitid|placementid)$/.test(q)&&ident(a))placement=true;
 if(/^(imageurl|videourl|mediaurl|asseturl)$/.test(q)&&typeof a==="string"&&/^https?:\/\//i.test(a))media=true;
 if(/^(event|eventtype|action)$/.test(q)&&typeof a==="string"&&/^(impression|ad_impression|ad_click|adclick|ad_exposure)$/.test(a.toLowerCase()))event=true;
 scan(a,depth+1);
 }
 if(creative&&placement)mark("creative");
 if(creative&&placement&&media)mark("material");
 if(event&&(creative||placement))mark("tracking");
 }
 try{if(body)obj=JSON.parse(body);}catch(e){}
 if(!obj&&body&&/application\/x-www-form-urlencoded/i.test(String((s.headers||{})["Content-Type"]||(s.headers||{})["content-type"]||""))){obj={};body.split("&").slice(0,100).forEach(function(pair){var i=pair.indexOf("=");if(i<0)return;try{var k=decodeURIComponent(pair.slice(0,i));if(/^(event|event_type|eventtype|action|ad_id|adid|creative_id|creativeid|ad_slot|adslot|placement_id|placementid|adunitid)$/i.test(k))obj[k]=decodeURIComponent(pair.slice(i+1).replace(/\+/g," "));}catch(e){}}); }
 if(body){x.bodyCount=(x.bodyCount||0)+1;}
 if(obj&&typeof obj==="object"){x.parsed++;scan(obj,0);}
 if(body&&/\b(?:ad_id|creative_id|adslot|ad_unit_id)\b/i.test(body)&&/\b(?:impression_url|click_url|tracking_url|ad_tracking)\b/i.test(body))mark("paired");
 if(body&&/<(?:AdSystem|AdTitle|ClickThrough|TrackingEvents)(?:\s|>)/i.test(body)&&/<(?:MediaFile|Impression)(?:\s|>)/i.test(body))mark("vast");
 if(/\/(?:ad[s]?\/(?:impression|click|track)|ad[_-]?(?:impression|click|track)|impression[_-]?(?:track|report))(?:\/|$)/i.test(p))mark("endpoint");
 if(/<VAST(?:\s|>)/i.test(body)&&/<(?:InLine|Wrapper)(?:\s|>)/i.test(body)&&/<(?:Impression|MediaFile)(?:\s|>)/i.test(body))mark("vast");
 if(/<script\b[^>]*\bsrc=["\x27][^"\x27]*(?:pagead\/js\/adsbygoogle|securepubads\.g\.doubleclick\.net\/tag\/js\/gpt\.js)/i.test(body))mark("htmlad");
 if(/<ins\b[^>]*\bclass=["\x27][^"\x27]*\badsbygoogle\b/i.test(body)&&/data-ad-slot\s*=/i.test(body))mark("htmlad");
 Object.keys(evidence).forEach(function(k){x.signals[k]=(x.signals[k]||0)+1;});
 db.hosts.sort(function(a,b){return b.lastSeen-a.lastSeen;});db.hosts=db.hosts.slice(0,250);
 if($persistentStore.write(JSON.stringify(db),K)===false)console.log("AdProbe: evidence write failed");
 }catch(e){console.log("AdProbe: request analysis error");}
 finally{$done({});}
})();