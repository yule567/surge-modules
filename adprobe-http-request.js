// Evidence classifier: no domain-name keyword gate, no raw bodies retained.
(function(){
 var K="adprobe_request_v5",r=$request||{},s=$request||{},u=String(r.url||""),m=/^https?:\/\/([^/:?#]+)/i.exec(u);
 try{
 if(!m)return;
 var h=m[1].toLowerCase(),p=u.replace(/^https?:\/\/[^/]+/i,"").split(/[?#]/)[0],now=Date.now();
 if(["chatgpt.com","openai.com","oaistatic.com","oaiusercontent.com","oaistatsig.com","ai.com","intercom.io","intercomcdn.com","workos.com","workoscdn.com","challenges.cloudflare.com","alipay.com","jdpay.com","apple.com","icloud.com","stripe.com","paypal.com"].some(function(d){return h===d||h.endsWith("."+d);}))return;
 var db={hosts:[]};try{var z=JSON.parse($persistentStore.read(K)||"null");if(z&&Array.isArray(z.hosts))db=z;}catch(e){}
 db.hosts=db.hosts.filter(function(x){return now-x.lastSeen<86400000;});
 var x=db.hosts.find(function(v){return v.host===h;});
 if(!x){x={host:h,count:0,parsed:0,signals:{},lastSeen:now};db.hosts.push(x);}
 x.count++;x.lastSeen=now;
 var evidence={},body=typeof s.body==="string"?s.body:"",obj=null,budget=2500;
 function mark(k){evidence[k]=true;}

 // Inspect only selected headers and URL parameter names; never persist values.
 function header(o,name){var a=(o&&o.headers)||{};var keys=Object.keys(a);for(var i=0;i<keys.length;i++)if(keys[i].toLowerCase()===name)return String(a[keys[i]]);return "";}
 function campaign(url){var q=String(url||"").split("#")[0].split("?").slice(1).join("?");return q.split("&").some(function(pair){var i=pair.indexOf("=");if(i<0||!pair.slice(i+1))return false;var k=pair.slice(0,i);try{k=decodeURIComponent(k);}catch(e){}return /^(?:[a-z0-9]+_)?aff(?:iliate)?(?:_id)?$|^(?:gclid|fbclid|ttclid|msclkid|utm_campaign|utm_source|ad_id|adid|campaign_id|click_id)$/i.test(k);});}
 var referer=header(r,"referer")||header(r,"referrer");
 var attributed=campaign(u)||campaign(referer);
 var post=/^(POST|PUT|PATCH)$/i.test(String(r.method||""));
 var telemetry=/(?:^|\/)(?:client[-_]?logs?|logs?|telemetry|analytics|events?|track(?:ing)?|beacon|reports?|collect)(?:\/|$)/i.test(p);
 var reqType=header(r,"content-type");
 var structured=/json|protobuf|grpc|msgpack|x-www-form-urlencoded/i.test(reqType);
 var status=Number(s.status||s.statusCode||0),cl=header(s,"content-length"),len=cl!==""?Number(cl):NaN;
 var shortAck=status>=200&&status<300&&(status===204||(Number.isFinite(len)&&len>=0&&len<=64));
 var dynamic=/dynamic|bypass|miss/i.test(header(s,"cf-cache-status")+" "+header(s,"x-cache"));
 if(attributed)mark("attribution");
 if(post&&telemetry){mark("telemetry");if(structured)mark("structuredPost");}
 if(post&&telemetry&&attributed)mark("attributedTelemetry");
 if(false&&post&&telemetry&&shortAck){mark("shortAck");if(status===202)mark("accepted");if(dynamic)mark("dynamic");if(attributed)mark("jointAttribution");}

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
 
 var raw=s.body,bytes=typeof raw==="string"?null:raw instanceof Uint8Array?raw:typeof ArrayBuffer!=="undefined"&&raw instanceof ArrayBuffer?new Uint8Array(raw):typeof ArrayBuffer!=="undefined"&&ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null;
 var format="unknown",dim=null;
 function ascii(a,b){var t="";for(var i=a;i<b&&i<bytes.length;i++)t+=String.fromCharCode(bytes[i]);return t;}
 function u16(i){return bytes[i]*256+bytes[i+1];}
 function u32(i){return bytes[i]*16777216+bytes[i+1]*65536+bytes[i+2]*256+bytes[i+3];}
 function utf8(b){if(typeof TextDecoder!=="undefined")return new TextDecoder().decode(b);var out="";for(var i=0;i<b.length;i++){var c=b[i];if(c<128)out+=String.fromCharCode(c);else if(c>=194&&c<224&&i+1<b.length)out+=String.fromCharCode(((c&31)<<6)|(b[++i]&63));else if(c>=224&&c<240&&i+2<b.length)out+=String.fromCharCode(((c&15)<<12)|((b[++i]&63)<<6)|(b[++i]&63));else if(c>=240&&c<245&&i+3<b.length){var v=((c&7)<<18)|((b[++i]&63)<<12)|((b[++i]&63)<<6)|(b[++i]&63);v-=65536;out+=String.fromCharCode(55296+(v>>10),56320+(v&1023));}else out+="\ufffd";}return out;}
 function proto(b){var i=0,n=0,strings=[];function v(){var x=0,k=1;for(var j=0;j<10&&i<b.length;j++){var c=b[i++];x+=(c&127)*k;if(c<128)return x;k*=128;}throw Error("varint");}try{while(i<b.length&&n<300){var tag=v(),wire=tag%8;if(tag<8||tag>4294967295) return null;n++;if(wire===0)v();else if(wire===1)i+=8;else if(wire===5)i+=4;else if(wire===2){var len=v();if(len>b.length-i)return null;if(len>0&&len<=8192){var t=utf8(b.subarray(i,i+len));if(!/[\x00-\x08\x0e-\x1f\ufffd]/.test(t))strings.push(t);}i+=len;}else return null;if(i>b.length)return null;}return i===b.length&&n>=2?strings:null;}catch(e){return null;}}
 function msgpack(b){var i=0,n=0;function take(k){if(i+k>b.length)throw Error("end");var v=0;while(k--)v=v*256+b[i++];return v;}function str(k){if(k>65536||i+k>b.length)throw Error("len");var t=utf8(b.subarray(i,i+k));i+=k;return t;}function read(d){if(d>12||++n>2500)throw Error("limit");var c=take(1),k,j,o;if(c<128)return c;if(c>=224)return c-256;if(c>=160&&c<192)return str(c&31);if(c>=128&&c<144){k=c&15;o=Object.create(null);for(j=0;j<k;j++){var key=read(d+1);if(typeof key!=="string")throw Error("key");o[key]=read(d+1);}return o;}if(c>=144&&c<160){k=c&15;o=[];for(j=0;j<k;j++)o.push(read(d+1));return o;}if(c===192)return null;if(c===194||c===195)return c===195;if(c===204||c===205||c===206)return take(1<<(c-204));if(c===208||c===209||c===210){k=1<<(c-208);var z=take(k),max=Math.pow(256,k);return z>=max/2?z-max:z;}if(c>=217&&c<=219)return str(take(1<<(c-217)));if(c===220||c===221){k=take(c===220?2:4);if(k>2500)throw Error("limit");o=[];for(j=0;j<k;j++)o.push(read(d+1));return o;}if(c===222||c===223){k=take(c===222?2:4);if(k>2500)throw Error("limit");o=Object.create(null);for(j=0;j<k;j++){var key=read(d+1);if(typeof key!=="string")throw Error("key");o[key]=read(d+1);}return o;}if(c>=196&&c<=198){k=take(1<<(c-196));if(i+k>b.length)throw Error("end");i+=k;return null;}throw Error("unsupported");}try{var x=read(0);return i===b.length&&x&&typeof x==="object"?x:null;}catch(e){return null;}}
 var ct="";Object.keys(s.headers||{}).forEach(function(k){if(k.toLowerCase()==="content-type")ct=String(s.headers[k]).toLowerCase();});
 if(bytes&&bytes.length){
 var b=bytes.subarray(0,262144);
 if(bytes.length>=24&&bytes[0]===137&&ascii(1,4)==="PNG"){format="PNG";dim=[u32(16),u32(20)];}
 else if(bytes.length>=10&&/^GIF8/.test(ascii(0,6))){format="GIF";dim=[bytes[6]+256*bytes[7],bytes[8]+256*bytes[9]];}
 else if(bytes.length>=4&&bytes[0]===255&&bytes[1]===216){format="JPEG";var j=2;while(j+8<b.length){if(b[j++]!==255)break;var c=b[j++];if(c===216||c===217)continue;var len=u16(j);if(len<2)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].indexOf(c)>=0){dim=[u16(j+5),u16(j+3)];break;}j+=len;}}
 else if(bytes.length>=12&&ascii(0,4)==="RIFF"&&ascii(8,12)==="WEBP"){format="WebP";if(bytes.length>=30&&ascii(12,16)==="VP8X")dim=[1+bytes[24]+256*bytes[25]+65536*bytes[26],1+bytes[27]+256*bytes[28]+65536*bytes[29]];else if(bytes.length>=25&&ascii(12,16)==="VP8L"&&bytes[20]===47)dim=[1+bytes[21]+((bytes[22]&63)<<8),1+(bytes[22]>>6)+(bytes[23]<<2)+((bytes[24]&15)<<10)];else if(bytes.length>=30&&ascii(12,16)==="VP8 "&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42)dim=[(bytes[26]+256*bytes[27])&16383,(bytes[28]+256*bytes[29])&16383];}
 else if(bytes.length>=12&&ascii(4,8)==="ftyp")format="ISO媒体容器";
 else if(bytes.length>=4&&bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163)format="WebM/EBML";
 else if(bytes.length>=3&&bytes[0]===31&&bytes[1]===139)format="gzip压缩";
 else {body=utf8(b);if(/msgpack|messagepack/.test(ct)&&bytes.length===b.length){obj=msgpack(b);format=obj?"MessagePack":"MessagePack未完整解析";}else if(/protobuf|grpc|octet-stream/.test(ct)&&bytes.length===b.length){var pb=b;if(/grpc/.test(ct)&&b.length>=5&&b[0]===0&&u32(1)===b.length-5)pb=b.subarray(5);var ps=proto(pb);if(ps){format="Protobuf结构候选";body=ps.join("\n");}else format="二进制/协议未识别";}else if(!/[\x00-\x08\x0e-\x1f]/.test(body.slice(0,512)))format="文本";else format="二进制/协议未识别";}
 if(format==="PNG"||format==="GIF"||format==="JPEG"||format==="WebP"||format==="ISO媒体容器"||format==="WebM/EBML"||format==="gzip压缩")body="";
 }else if(body)format="文本";
 if(dim&&dim[0]>0&&dim[1]>0){x.mediaSizes=x.mediaSizes||{};var dk=dim.join("×");if(Object.keys(x.mediaSizes).length<12||x.mediaSizes[dk])x.mediaSizes[dk]=(x.mediaSizes[dk]||0)+1;}
 if((bytes&&bytes.length)||(typeof raw==="string"&&raw.length)){x.bodyCount=(x.bodyCount||0)+1;x.formats=x.formats||{};x.formats[format]=(x.formats[format]||0)+1;}
 if(body&&/(?:\/(?:ad[s]?\/(?:impression|click|track)|ad[_-]?(?:impression|click|track)))(?:[/?\s"']|$)/i.test(body)&&/\b(?:creative[_-]?id|ad[_-]?id|ad[_-]?slot|placement[_-]?id)\b/i.test(body))mark("paired");

 try{if(!obj&&body)obj=JSON.parse(body);}catch(e){}
 if(!obj&&/application\/x-www-form-urlencoded/.test(ct)){obj=Object.create(null);body.split("&").slice(0,100).forEach(function(p){var i=p.indexOf("=");if(i<0)return;try{obj[decodeURIComponent(p.slice(0,i))]=decodeURIComponent(p.slice(i+1).replace(/\+/g," "));}catch(e){}});}
 if(obj&&typeof obj==="object"){x.parsed++;scan(obj,0);}
 if(/\/(?:ad[s]?\/(?:impression|click|track)|ad[_-]?(?:impression|click|track)|impression[_-]?(?:track|report))(?:\/|$)/i.test(p))mark("endpoint");
 if(/<VAST(?:\s|>)/i.test(body)&&/<(?:InLine|Wrapper)(?:\s|>)/i.test(body)&&/<(?:Impression|MediaFile)(?:\s|>)/i.test(body))mark("vast");
 if(/<script\b[^>]*\bsrc=["\x27][^"\x27]*(?:pagead\/js\/adsbygoogle|securepubads\.g\.doubleclick\.net\/tag\/js\/gpt\.js)/i.test(body))mark("htmlad");
 if(/<ins\b[^>]*\bclass=["\x27][^"\x27]*\badsbygoogle\b/i.test(body)&&/data-ad-slot\s*=/i.test(body))mark("htmlad");
 Object.keys(evidence).forEach(function(k){x.signals[k]=(x.signals[k]||0)+1;});
 db.hosts.sort(function(a,b){return b.lastSeen-a.lastSeen;});db.hosts=db.hosts.slice(0,250);
 if($persistentStore.write(JSON.stringify(db),K)===false)console.log("AdProbe: evidence write failed");
 }catch(e){console.log("AdProbe: response analysis error");}
 finally{$done({});}
})();