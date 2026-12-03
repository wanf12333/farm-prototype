'use strict';
const $=id=>document.getElementById(id), frame=$('scene'),statusLine=$('status');
let preview, rows=[], running=false, sequence=0, pending=null, slowTimer;
const mp=$('mp'), boot=$('boot');
const companyOrigin='https://xiaoman-farm.com';
function tellHost(message){if(parent!==window)parent.postMessage(message,companyOrigin);}
let progressTimer;
function showLoading(message,failed=false){
 clearInterval(progressTimer);
 clearTimeout(slowTimer);boot.hidden=false;$('stage').textContent=message;$('retry').hidden=!failed;statusLine.textContent=message;
 if(!failed)progressTimer=setInterval(()=>{
  if(boot.hidden)return;
  try{const target=frame.hidden?mp:frame;const records=target.contentWindow.performance.getEntriesByType('resource');if(records.length)$('stage').textContent=message.replace(/…$/,'')+' · 已载入 '+records.length+' 个资源';}catch{}
 },700);
 if(!failed)slowTimer=setTimeout(()=>{if(!boot.hidden){$('stage').textContent='仍在加载场景资源…';$('retry').hidden=false;}},12000);
}
function hideLoading(){clearTimeout(slowTimer);clearInterval(progressTimer);boot.hidden=true;}
$('retry').onclick=()=>location.reload();
addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==companyOrigin)return;
 if(typeof e.data?.previewRoute==='string'&&location.hash.slice(1)!==e.data.previewRoute)openScene(e.data.previewRoute);
 if(e.data?.oldEdits&&typeof e.data.oldEdits==='string'&&e.data.oldEdits.length<=1000000){
  try{const key='farm.ui.preview.edits.v1';const values=JSON.parse(e.data.oldEdits);
   if(values&&typeof values==='object'&&!Array.isArray(values)&&!localStorage.getItem(key)){localStorage.setItem(key,e.data.oldEdits);if(preview){Object.assign(preview.preferences,values);preview.restore();}}}catch{}
 }
});
tellHost({previewConnected:true});
const nativePages={mpGarden:'我的菜园',mpAdopt:'认养选购（小程序）',mpCompleted:'体验已完成',mpInbox:'消息中心',mpMessage:'消息详情',mpOrders:'订单列表',mpOrder:'订单详情',mpEntry:'登录启动页'};
const nativeDetailPages=new Set(['mpAddresses','mpGifts','mpGift5','mpGift15','mpGift30','mpGiftLegacy']);
function selectRoute(id){history.replaceState(null,'','#'+id);tellHost({previewRoute:id});document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.id===id)));document.body.classList.remove('tools');}
const sceneRoutes=[["game","游戏农场"],["menu","农场菜单"],["profile","农场信息"],["collect","收集奖励"],["sign","每日签到"],["shop","种子商店"],["fert","肥料商店"],["stock","收成仓库"],["seedpick","空地选种"],["fertAction","地块施肥"],["harvest","成熟地块"],["locked","未开放地块"],["tasks","田园任务"],["achieve","农场成就"],["atlas","作物图鉴"],["friends","好友"],["share","分享菜园"],["animal","动物委托"],["gain","获得奖励"],["personal","个人资料"],["visitors","访客记录"],["quality","品质种子"],["rename","农场改名"],["manual","新手教学"],["realPending","真实农场提醒"],["real","真实农场"],["rBed","空地选作物"],["rPlanted","已种地块"],["rGarden","我的菜园"],["rRights","菜园权益"],["rPlantings","种植记录"],["rTasks","农事待办"],["wallet","钻石钱包"],["ledger","钱包记录"],["rServices","农场服务"],["rHostStatus","当前菜园托管"],["rHost","托管套餐"],["rLand","认养套餐（小游戏）"],["rSeedQuote","播种安排"],["rPhoto","农场实拍"],["rLog","农事日志"],["rHarvest","采收进度"],["rWater","浇水建议"],["rKnowledge","作物科普"],["rProgress","服务进度"],["rGuide","真实农场指南"]];
for(const [i,[id,title]] of sceneRoutes.entries()){const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.id=id;b.onclick=()=>openScene(id);$(i>=25?'real':'game').append(b);}
for(const [id,title] of Object.entries(nativePages)){const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.id=id;b.onclick=()=>openScene(id);$('native-pages').append(b);}
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==mp.contentWindow||mp.hidden)return;if(e.data?.nativeError){showLoading('小程序界面未能打开，请重新加载',true);return;}
 if(e.data?.nativeReady===location.hash.slice(1)){hideLoading();statusLine.textContent='微信小程序原版页面模板 · 本地示例数据';return;}
 if(nativePages[e.data?.miniRoute]||nativeDetailPages.has(e.data?.miniRoute))selectRoute(e.data.miniRoute);else if(['real','collect'].includes(e.data?.cocosRoute))openScene(e.data.cocosRoute);});
function read(){if(!preview)return;rows=preview.inspect();$('nodes').replaceChildren(...rows.map((r,i)=>new Option(r.text,i)));fill();}
function fill(){const r=rows[$('nodes').value];if(!r)return;$('word').value=r.text;$('size').value=r.size;$('px').value=Math.round(r.x);$('py').value=Math.round(r.y);}
function openScene(id){
 const token=++sequence;selectRoute(id);
 if(nativePages[id]||nativeDetailPages.has(id)){
  pending=null;frame.hidden=true;mp.hidden=false;$('tools').hidden=true;
  if(mp.contentDocument?.documentElement?.dataset.route===id && mp.contentDocument.querySelector('#page')?.childNodes.length){hideLoading();statusLine.textContent='微信小程序原版页面模板 · 本地示例数据';}
  else showLoading('正在打开小程序页面…');
  const url=new URL('./miniprogram/index.html#'+id,location.href).href;if(mp.src!==url)mp.src=url;return;
 }
 frame.hidden=false;mp.hidden=true;$('tools').hidden=false;
 pending={id,token};
 if(!frame.hasAttribute('src'))frame.src=frame.dataset.src+(document.querySelector('#real [aria-current=true]')?'&real=1':'');
 showLoading(preview?'正在打开所选界面…':'正在加载游戏与场景资源…');
 drain();
}
async function drain(){
 if(running||!preview||!pending)return;
 running=true;try{
  while(pending){
   const {id,token}=pending;pending=null;
   try{const selected=await preview.go(id);if(token!==sequence)continue;
    selectRoute(selected);preview.restore();hideLoading();statusLine.textContent='可直接点击游戏画面';if($('tools').open)read();
   }catch(e){if(token===sequence)showLoading(e.message||'场景未能打开',true);}
  }
 }finally{running=false;}
}
function ready(){const api=frame.contentWindow.farmPreview;if(!api||api===preview)return;preview=api;drain();}
addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
 if(nativeDetailPages.has(e.data?.giftRoute)){openScene(e.data.giftRoute);return;}
 if(e.data==='farm-preview-ready')ready();
 else if(e.data?.farmPreviewError&&mp.hidden)showLoading('加载失败：'+e.data.farmPreviewError,true);
});
openScene(location.hash.slice(1)||'game');
$('read').onclick=read;$('nodes').onchange=fill;$('tools').ontoggle=()=>{if($('tools').open)read();};
$('save').onclick=()=>{const row=rows[$('nodes').value];if(!row)return;const size=+$('size').value,x=+$('px').value,y=+$('py').value;if(size<1||size>200||![size,x,y].every(Number.isFinite))return;try{preview.edit(row.path,{text:$('word').value,size,x,y});statusLine.textContent='已保存到本机预览';}catch(e){statusLine.textContent=e.message;}};
$('export').onclick=()=>{if(!preview)return;const a=document.createElement('a');a.download='小满农场-界面修改.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(preview.preferences,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('mobile').onclick=()=>document.body.classList.toggle('tools');
addEventListener('hashchange',()=>openScene(location.hash.slice(1)||'game'));
