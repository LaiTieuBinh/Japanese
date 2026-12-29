/* Dùng chung cho Nghe N5, Nghe N4 và Nghe N3 (n3/nghe). Mỗi trang có bai.js riêng (danh sách BAI) và tên kho lưu riêng ở <html data-kho>. */
const KHO=document.documentElement.dataset.kho+'-';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ja=s=>esc(s).replace(/\{([^|{}]+)\|([^}]+)\}/g,'<ruby>$1<rt>$2</rt></ruby>');   // {漢字|かな} thành furigana
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const store={get(k,d){try{return JSON.parse(localStorage.getItem(KHO+k))??d}catch(e){return d}},set(k,v){try{v===null?localStorage.removeItem(KHO+k):localStorage.setItem(KHO+k,JSON.stringify(v))}catch(e){}}};
let mine=store.get('video',[]);          // video người học tự dán link
const TRONG={id:'',title:'Chưa có video',mondai:[]};   // khi danh sách còn trống
const dau=()=>(BAI[0]||mine[0]||TRONG).id;
let bai,tab='q',mon=0,sub=[],ans={},cur=null,seg=null,player=null,ready=false,pending=null;
const allQ=()=>bai.mondai.flatMap((m,i)=>m.qs.map((q,j)=>({...q,m:i,j,k:m.n+'-'+(j+1)})));
const find=k=>allQ().find(q=>q.k===k);

/* ---------- Video ---------- */
function say(t){$('msg').textContent=t;$('msg').hidden=!t}
// Chỉ tạo trình phát khi đã có video và YouTube tải xong
function taoPlayer(){if(player||!bai.id||!window.YT?.Player)return;player=new YT.Player('yt',{videoId:bai.id,playerVars:{playsinline:1,rel:0,fs:matchMedia('(pointer:coarse)').matches?1:0},events:{
  onReady(){ready=true;player.setPlaybackRate(+$('rate').value);if(bai.id&&player.getVideoData?.()?.video_id!==bai.id)player.cueVideoById(bai.id);if(pending){pending();pending=null}},
  onStateChange:titleOf,
  onError(e){say([101,150,153].includes(e.data)?'Chủ video này không cho nhúng. Bạn chọn video khác nhé.':'Không mở được video. Bạn kiểm tra lại link.')}}})}
window.onYouTubeIframeAPIReady=taoPlayer;
{const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>say('Không tải được trình phát YouTube. Bạn kiểm tra mạng rồi tải lại trang.');document.head.append(s)}
// Video tự dán: lấy tên từ trình phát
function titleOf(){const d=player.getVideoData?.();const v=d&&mine.find(x=>x.id===d.video_id);if(v&&d.title&&v.title!==d.title){v.title=d.title;store.set('video',mine);list()}}
function play(from,to,k){const go=()=>{seg=to?{from,to}:null;player.seekTo(from,true);player.playVideo()};
  if(k)setCur(k);ready?go():pending=go}
const playQ=q=>play(q.s,$('hold').checked?q.stop:q.e,q.k), playS=q=>play(q.sc,q.e,q.k);
window.pauseAll=()=>{if(document.body.classList.contains('big'))phongTo(false);if(ready)player.pauseVideo();};   // trang chung gọi khi chuyển tab
let nowLine=-1;
setInterval(()=>{if(!ready||!player.getCurrentTime)return;const t=player.getCurrentTime();if(player.getPlayerState()!==1)return;
  if(seg){if(t<seg.from-2||t>seg.to+2)seg=null;             // người học tự tua đi chỗ khác
    else if(t>=seg.to){seg=null;player.pauseVideo()}}
  const q=allQ().findLast(q=>t>=q.s-.3&&t<q.e+.5);if(q&&q.k!==cur)setCur(q.k);
  const i=sub.findLastIndex(l=>t>=l.t);if(i!==nowLine){nowLine=i;markLine()}
},200);
function markLine(){document.querySelectorAll('.lines .on').forEach(e=>e.classList.remove('on'));const e=document.querySelector(`.lines [data-l="${nowLine}"]`);if(e){e.classList.add('on');if(innerWidth>860)e.scrollIntoView({block:'nearest'})}}
function setCur(k){cur=k;document.querySelectorAll('.card').forEach(c=>c.classList.toggle('now',c.dataset.k===k));address()}
function address(){const h='#'+bai.id+(cur?'/'+cur:'');if(location.hash!==h){history.replaceState(null,'',h);dispatchEvent(new Event('hashchange'))}}

/* ---------- Phụ đề người học dán vào ---------- */
function parseSub(txt){const out=[];let c=null;for(let l of txt.replace(/\r/g,'').split('\n')){l=l.trim();if(!l||/^WEBVTT|^(Kind|Language):/.test(l))continue;
    const m=l.match(/^[\[(]?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,]\d+)?[\])]?\s*(?:-->\s*[\d:.,]+.*)?(.*)$/);
    if(m){c={t:(+m[1]||0)*3600+ +m[2]*60+ +m[3],x:''};out.push(c);l=m[4]}
    else if(/^\d+$/.test(l))continue;                       // số thứ tự trong file .srt
    l=l.replace(/^(?:\d+\s*(?:giờ|phút|giây|hours?|minutes?|seconds?)[,\s]*)+/i,'').replace(/<[^>]+>/g,'').trim();
    if(c&&l)c.x+=(c.x?' ':'')+l}
  return out.filter(l=>l.x).sort((a,b)=>a.t-b.t)}
const linesHTML=(a,b)=>{const h=sub.map((l,i)=>l.t>=a&&l.t<b?`<button data-l="${i}"><i>${mmss(l.t)}</i><span lang="ja" class="jp">${esc(l.x)}</span></button>`:'').join('');return h&&`<div class="lines">${h}</div>`};

const trong=q=>[q.s-1,(allQ().find(x=>x.s>q.s)?.s??1e9)-1];

/* ---------- Vẽ ---------- */
function list(){$('bai').innerHTML=(bai.id?[...BAI,...mine]:[TRONG]).map(b=>`<option value="${b.id}">${esc(b.title||'Video '+b.id)}</option>`).join('');$('bai').value=bai.id;$('del').hidden=!mine.some(x=>x.id===bai.id)}
function chips(){$('mon').hidden=!bai.mondai.length;$('mon').innerHTML=bai.mondai.map((m,i)=>{const d=m.qs.filter((q,j)=>ans[m.n+'-'+(j+1)]?.done).length;return`<button data-m="${i}" aria-pressed="${i===mon}"><span lang="ja" class="jp">問題${m.n}</span><small>${d}/${m.qs.length}</small></button>`}).join('')}
function qCard(q){const s=ans[q.k]||{},m=bai.mondai[q.m],o=q.o||Array(m.so||3).fill('');
  return`<article class="card${q.k===cur?' now':''}" data-k="${q.k}"><div class="top"><h3 lang="ja">${q.j+1}番</h3><span class="t">${mmss(q.s)}</span><button class="main" data-do="play">▶ Nghe</button></div>
  ${m.an??m.n===4?`<details class="ask"${s.ask?' open':''}><summary>Xem gợi ý</summary><p lang="ja" class="jp">${ja(q.ask)}</p></details>`:`<p lang="ja" class="jp quest">${ja(q.ask)}</p>`}
  <div class="opts${q.o?'':' num'}" style="--so:${o.length}">${o.map((x,i)=>`<label class="opt${s.done?(i+1===q.a?' ok':i+1===s.v?' bad':''):''}"><input type="radio" name="r${q.k}" value="${i+1}"${s.v===i+1?' checked':''}><b>${i+1}</b>${x?`<span lang="ja" class="jp">${ja(x)}</span>`:''}</label>`).join('')}</div>
  <div class="row"><button class="main" data-do="check">Chấm điểm câu này</button><button data-do="reset">Làm lại</button></div>
  ${s.warn?'<p class="msg">Bạn chọn một đáp án trước đã.</p>':''}
  ${s.done?`<div class="res${s.v===q.a?' good':''}"><b>${s.v===q.a?'Đúng rồi.':'Chưa đúng. Đáp án là '+q.a+'.'}</b> ${esc(q.why)}<br><button data-do="script">Xem script câu này</button></div>`:''}</article>`}
function sCard(q){const l=linesHTML(...trong(q));
  return`<article class="card${q.k===cur?' now':''}" data-k="${q.k}"><div class="top"><h3 lang="ja">${q.j+1}番</h3><span class="t">${mmss(q.sc)}</span><button class="main" data-do="show">▶ Hiện script trên video</button></div>
  <p class="sum">${esc(q.sum)}</p>
  <table class="voc"><tbody>${q.v.map(r=>`<tr><td lang="ja" class="jp">${esc(r[0])}</td><td lang="ja" class="jp">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table>${l&&'<h4>Phụ đề theo thời gian</h4>'+l}</article>`}
const pasteHTML=()=>`<details class="paste"${bai.mondai.length||sub.length?'':' open'}><summary>${sub.length?'Phụ đề của bạn: '+sub.length+' dòng':'Dán phụ đề để xem chữ chạy theo tiếng'}</summary>
  <ol><li>Mở video này trên YouTube, bấm “thêm” ở phần mô tả rồi chọn “Hiện bản chép lời”.</li><li>Bôi đen cả bản chép lời, kèm mốc giờ, rồi sao chép.</li><li>Dán vào ô dưới, hoặc chọn file .srt, .vtt.</li></ol>
  <textarea id="txt" aria-label="Phụ đề" placeholder="0:26&#10;…"></textarea><input type="file" id="file" accept=".srt,.vtt,.txt" aria-label="Chọn file phụ đề">
  <div class="row"><button class="main" data-do="save">Lưu phụ đề</button>${sub.length?'<button data-do="clear">Xóa phụ đề</button>':''}</div><p class="msg" id="pm" role="status"></p></details>`;
function draw(){chips();document.body.classList.toggle('trong',!bai.id);for(const[i,t]of[['t-q','q'],['t-s','s']])$(i).setAttribute('aria-selected',tab===t);
  if(!bai.id){$('body').innerHTML='<p class="none">Chưa có bài nghe nào. Bạn dán link YouTube vào ô “Mở video”, hoặc gửi link cho Claude để soạn câu hỏi theo từng mondai.</p>';return}
  const m=bai.mondai[mon],qs=allQ().filter(q=>q.m===mon);
  const g=m?`<div class="guide"><h2><span lang="ja" class="jp">問題${m.n}　${ja(m.name)}</span></h2>${tab==='q'?`<p lang="ja" class="jp">${ja(m.guide)}</p>`:''}</div>`:'';
  $('body').innerHTML=tab==='q'?(m?g+qs.map(qCard).join(''):'<p class="none">Video này chưa có câu hỏi. Bạn gửi link cho Claude để soạn câu hỏi theo từng mondai.</p>')
    :pasteHTML()+(m?g+qs.map(sCard).join(''):linesHTML(0,1e9));
  nowLine=-1}
const toCard=k=>document.querySelector(`.card[data-k="${k}"]`)?.scrollIntoView({block:'start'});
function redraw(k){const o=document.querySelector(`.card[data-k="${k}"]`);if(!o)return;const d=document.createElement('div');d.innerHTML=(tab==='q'?qCard:sCard)(find(k));o.replaceWith(d.firstChild);chips()}

/* ---------- Thao tác ---------- */
$('body').addEventListener('click',e=>{const line=e.target.closest('[data-l]');if(line)return play(sub[line.dataset.l].t,null);
  const b=e.target.closest('[data-do]');if(!b)return;const k=b.closest('.card')?.dataset.k,q=k&&find(k),d=b.dataset.do;
  if(d==='play')playQ(q);
  if(d==='show')playS(q);
  if(d==='check'){const s=ans[k]||={};s.warn=!s.v;s.done=!!s.v;redraw(k)}
  if(d==='reset'){delete ans[k];redraw(k)}
  if(d==='script'){tab='s';draw();setCur(k);toCard(k);playS(q)}
  if(d==='save')saveSub($('txt').value);
  if(d==='clear'){sub=[];store.set('sub-'+bai.id,null);draw()}});
$('body').addEventListener('change',e=>{if(e.target.type==='radio'){const k=e.target.closest('.card').dataset.k,s=ans[k]||={};s.v=+e.target.value;s.warn=false;if(s.done){s.done=false;redraw(k)}}
  if(e.target.id==='file'&&e.target.files[0])e.target.files[0].text().then(saveSub)});
$('body').addEventListener('toggle',e=>{if(e.target.matches('.ask'))(ans[e.target.closest('.card').dataset.k]||={}).ask=e.target.open},true);
function saveSub(t){const p=parseSub(t);if(!p.length){$('pm').textContent='Chưa thấy mốc giờ nào. Bạn sao chép cả phần giờ (ví dụ 0:26) nhé.';return}sub=p;store.set('sub-'+bai.id,p);draw()}
$('mon').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){mon=+b.dataset.m;draw();$('body').scrollTop=0}});
$('t-q').onclick=()=>{tab='q';draw();if(cur)toCard(cur)};
$('t-s').onclick=()=>{tab='s';draw();if(cur)toCard(cur)};
/* Phóng to: video chiếm trọn trang (chạy ở mọi trình duyệt), rồi xin thêm toàn màn hình nếu máy cho phép */
function phongTo(on){document.body.classList.toggle('big',on);$('big').textContent=on?'✕ Thu nhỏ':'⤢ Phóng to';$('big').setAttribute('aria-pressed',on);
  try{if(on)document.documentElement.requestFullscreen?.()?.then(()=>matchMedia('(pointer:coarse)').matches&&screen.orientation?.lock?.('landscape')).catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{})}catch(e){}}
$('big').onclick=()=>phongTo(!document.body.classList.contains('big'));
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('big'))phongTo(false)});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('big'))phongTo(false)});
$('rate').onchange=e=>ready&&player.setPlaybackRate(+e.target.value);
$('again').onclick=()=>{const q=(cur&&find(cur))||allQ()[0];q?playQ(q):bai.id&&play(0,null)};
$('bai').onchange=e=>open_(e.target.value);
$('del').onclick=()=>{mine=mine.filter(x=>x.id!==bai.id);store.set('video',mine);store.set('sub-'+bai.id,null);open_(dau())};
$('add').onsubmit=e=>{e.preventDefault();const id=($('link').value.trim().match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})(?![\w-])/)||$('link').value.trim().match(/^([\w-]{11})$/)||[])[1];
  if(!id)return say('Link chưa đúng. Ví dụ: https://www.youtube.com/watch?v='+(dau()||'xxxxxxxxxxx'));
  if(![...BAI,...mine].some(x=>x.id===id)){mine.push({id,title:''});store.set('video',mine)}
  $('link').value='';open_(id)};
function open_(id,k){bai=BAI.find(b=>b.id===id)||{...(mine.find(b=>b.id===id)||TRONG),mondai:[]};ans={};cur=k&&find(k)?k:null;mon=cur?find(cur).m:0;seg=null;sub=store.get('sub-'+id,[]);say('');
  if(!bai.mondai.length)tab='s';else tab='q';
  list();draw();taoPlayer();address();if(cur)toCard(cur);
  if(ready&&!id)player.stopVideo();
  else if(ready&&player.getVideoData?.()?.video_id!==id){player.cueVideoById(id);player.setPlaybackRate(+$('rate').value)}}
function fromHash(){const[id,k]=location.hash.slice(1).split('/');const ok=[...BAI,...mine].some(b=>b.id===id);return[ok?id:dau(),ok?k:null]}
addEventListener('hashchange',()=>{const[id,k]=fromHash();if(id!==bai.id||(k||null)!==cur)open_(id,k)});
open_(...fromHash());
