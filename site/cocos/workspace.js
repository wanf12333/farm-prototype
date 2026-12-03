'use strict';
const $=id=>document.getElementById(id), frame=$('scene'),statusLine=$('status');
let preview,rows=[],running=false,sequence=0;
const mp=$('mp');
const nativePages={mpGarden:'我的菜园',mpAdopt:'认养选购（小程序）',mpCompleted:'体验已完成',mpInbox:'消息中心',mpMessage:'消息详情',mpOrders:'订单列表',mpOrder:'订单详情',mpEntry:'登录启动页'};
function selectRoute(id){history.replaceState(null,'','#'+id);document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.id===id)));document.body.classList.remove('tools');}
for(const [id,title] of Object.entries(nativePages)){const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.id=id;b.onclick=()=>openScene(id);$('native-pages').append(b);}
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==mp.contentWindow||mp.hidden)return;if(nativePages[e.data?.miniRoute])selectRoute(e.data.miniRoute);else if(e.data?.cocosRoute==='real')openScene('real');});
function read(){if(!preview)return;rows=preview.inspect();$('nodes').replaceChildren(...rows.map((r,i)=>new Option(r.text,i)));fill();}
function fill(){const r=rows[$('nodes').value];if(!r)return;$('word').value=r.text;$('size').value=r.size;$('px').value=Math.round(r.x);$('py').value=Math.round(r.y);}
async function openScene(id){
 if(nativePages[id]){sequence++;frame.hidden=true;mp.hidden=false;$('tools').hidden=true;selectRoute(id);statusLine.textContent='微信小程序原版页面模板 · 本地示例数据';mp.src='./miniprogram/index.html#'+id;return;}
 frame.hidden=false;mp.hidden=true;$('tools').hidden=false;
 if(!preview){selectRoute(id);statusLine.textContent='正在加载 Cocos 场景…';return;}if(running)return;running=true;const token=++sequence;
 try{const selected=await preview.go(id);if(token!==sequence)return;history.replaceState(null,'','#'+selected);document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.id===selected)));preview.restore();statusLine.textContent='可直接点击右侧游戏画面';document.body.classList.remove('tools');if($('tools').open)read();}
 catch(e){statusLine.textContent=e.message;}
 finally{running=false;}
}
function ready(){preview=frame.contentWindow.farmPreview;if(!preview)return;for(const n of [$('game'),$('real')])n.replaceChildren();for(const x of preview.list()){const b=document.createElement('button');b.type='button';b.textContent=x.title;b.dataset.id=x.id;b.onclick=()=>openScene(x.id);$(x.real?'real':'game').append(b);}if(mp.hidden||!nativePages[location.hash.slice(1)])openScene(location.hash.slice(1)||'game');}
addEventListener('message',e=>{if(e.source!==frame.contentWindow||e.origin!==location.origin)return;if(e.data==='farm-preview-ready')ready();else if(e.data?.farmPreviewError)statusLine.textContent=e.data.farmPreviewError;});
if(nativePages[location.hash.slice(1)])openScene(location.hash.slice(1));
if(frame.contentWindow.farmPreview)ready();
$('read').onclick=read;$('nodes').onchange=fill;$('tools').ontoggle=()=>{if($('tools').open)read();};
$('save').onclick=()=>{const row=rows[$('nodes').value];if(!row)return;const size=+$('size').value,x=+$('px').value,y=+$('py').value;if(size<1||size>200||![size,x,y].every(Number.isFinite))return;try{preview.edit(row.path,{text:$('word').value,size,x,y});statusLine.textContent='已保存到本机预览';}catch(e){statusLine.textContent=e.message;}};
$('export').onclick=()=>{if(!preview)return;const a=document.createElement('a');a.download='小满农场-界面修改.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(preview.preferences,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('mobile').onclick=()=>document.body.classList.toggle('tools');
addEventListener('hashchange',()=>openScene(location.hash.slice(1)||'game'));
