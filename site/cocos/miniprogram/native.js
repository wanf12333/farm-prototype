'use strict';
import { addressRows, addressData, addressAction, backFromAddressForm, updateAddressField } from './preview-addresses.js';
const routes={mpAddresses:'addresses',mpGarden:'my-adoptions',mpInbox:'messages',mpMessage:'message-detail',mpOrders:'orders',mpOrder:'order',mpCompleted:'adoption-detail',mpEntry:'entry',mpAdopt:'adopt'};
for(const gift of window.previewGifts.entries())routes[gift.route]='fresh-gift';
routes.mpGifts='fresh-gifts';
import {adoptionSkus as skus} from '../preview-adoption.js';
const messages=[{id:'harvest',text:'小白菜可以采收了',read:false,icon:'delivery',category:'采收配送',summary:'你的体验菜园有一批小白菜已成熟。',dateDisplay:'12月2日',dateLabel:'今天',time:'09:30'},{id:'order',text:'菜园认养订单已支付',read:false,icon:'orders',category:'订单通知',summary:'打开查看订单明细。',dateDisplay:'12月1日',dateLabel:'昨天',time:'15:20'}];
const item={itemId:'trial',name:'一茬体验菜园',unitPrice:'149.00',quantity:1,domain:'示例农场',plotName:'1号地',area:'10 ㎡',crop:'小白菜',duration:'一个种植周期'};
const sampleOrder={id:'PREVIEW-001',product:item.name,status:'已支付',statusCode:'paid',createdAt:'2026-12-01 15:18',items:[item],paid:'149.00',gross:'149.00'};
const data={serverMode:true,navTop:10,navHeight:44,emptyGarden:true,farms:[],skus,recommendedSkuId:skus[1].skuId,selectedSkuId:'',detailSku:null,state:'idle',filter:'全部',filters:['全部','待支付','已支付','已取消'],orders:[sampleOrder],rows:messages,payments:[{paymentId:'example',channel:'微信支付',amountYuan:'149.00',statusText:'支付成功',paidAt:'2026-12-01 15:20'}],remoteItems:[item],remoteOrder:{title:item.name,status:'paid',statusText:'已支付',orderNo:sampleOrder.id,createdDisplay:sampleOrder.createdAt,grossYuan:'149.00',discountYuan:'0.00',payableYuan:'149.00'},paidYuan:'149.00',showFulfillmentCard:true,showRealFarm:true,firstCycleExperience:{complete:true,cropName:'小白菜',settledCount:2,beds:[{},{}],harvestRecords:[{key:'a',name:'小白菜',detail:'已完成本茬采收'}]}};
let selectedAddress='preview';
let current=routes[location.hash.slice(1)]?location.hash.slice(1):'mpGarden',selectedMessage=messages[0],stack=[],noticeTimer;
function note(str){const node=document.querySelector('#notice');clearTimeout(noticeTimer);node.textContent=str;node.hidden=false;noticeTimer=setTimeout(()=>node.hidden=true,2200);}
function route(next,remember=true){if(!routes[next])return;if(remember&&current!==next)stack.push(current);current=next;history.replaceState(null,'','#'+next);document.documentElement.scrollTop=0;parent.postMessage({miniRoute:next},location.origin);render();}
function back(){if(current==='mpAddresses'&&backFromAddressForm()){render();return;}if(stack.length){route(stack.pop(),false);}else if(current.startsWith('mpGift')&&current!=='mpGifts'){route('mpGifts',false);}else if(current==='mpGifts'){parent.postMessage({cocosRoute:'collect'},location.origin);}else if(current!=='mpGarden'){route('mpGarden',false);}else{parent.postMessage({cocosRoute:'real'},location.origin);}}
function act(name,el){
 if(name==='manage')return route('mpAddresses');
 if(current==='mpAddresses'&&['add','edit','remove','save','chooseLocation','region'].includes(name)){if(addressAction(name,el,note))render();return;}
 const row=window.previewGifts.entries().find(item=>item.route===current);
 if(name==='pickVegetable'&&row){
  const list=window.previewGifts.selection(row.tier),vegetable=el.dataset.name;
  if(el.dataset.action==='remove'){const index=list.indexOf(vegetable);if(index>=0)list.splice(index,1);}
  else if(list.length<row.portions)list.push(vegetable);
  window.previewGifts.select(row.tier,list);render();return;
 }
 if(name==='submit'&&row){if(window.previewGifts.claim(row.tier,window.previewGifts.selection(row.tier)))render();return;}
 if(name==='goBack')return back();
 if(name==='all'){messages.forEach(m=>m.read=true);}
 else if(name==='read'){selectedMessage=messages.find(m=>m.id===el.dataset.id)||messages[0];selectedMessage.read=true;return route('mpMessage');}
 else if(name==='openTarget')return route(selectedMessage.id==='order'?'mpOrder':'mpCompleted');
 else if(name==='showSkuDetail'){data.detailSku=skus.find(s=>s.skuId===el.dataset.skuId);return route('mpAdopt');}
 else if(name==='closeSkuDetail'){data.detailSku=null;}
 else if(name==='pickSku'){data.selectedSkuId=el.dataset.skuId;}
 else if(name==='filter'){data.filter=el.dataset.value;data.orders=data.filter==='全部'||data.filter===sampleOrder.status?[sampleOrder]:[];}
 else if(name==='detail'||name==='openFirstCycleOrder')return route('mpOrder');
 else if(name==='orders')return route('mpOrders');
 else if(name==='adopt'||name==='openFirstCycleAnnual')return route('mpAdopt');
 else if(name==='openGame'){parent.postMessage({cocosRoute:'real'},location.origin);return;}
 else if(name==='copyOrderNo'){navigator.clipboard?.writeText(sampleOrder.id).then(()=>note('订单号已复制'),()=>note(sampleOrder.id));return;}
 else if(name==='stopDetailTap'||name==='ignoreTap')return;
 else {note('该操作需要在微信小程序内完成');return;}
 render();
}
function element(node){
 if(typeof node==='string'||typeof node==='number')return document.createTextNode(String(node));
 if(!node)return document.createDocumentFragment();
 const map={'wx-image':'img','wx-button':'button','wx-input':'input','wx-radio':'input','wx-label':'label','wx-textarea':'textarea','wx-switch':'input'};
 const el=node.tag==='virtual'?document.createDocumentFragment():document.createElement(map[node.tag]||node.tag);
 const attrs=node.attr||{};
 if(node.tag==='wx-radio'){el.type='radio';el.name='preview-address';el.checked=Boolean(attrs.checked);el.style.cssText='width:18px;height:18px;padding:0;flex:none';el.style.accentColor=attrs.color||'#356447';}
 if(node.tag==='wx-switch'){el.type='checkbox';el.checked=Boolean(attrs.checked);el.onchange=()=>updateAddressField('primary',el.checked);}
 if(node.tag==='wx-picker'&&attrs.bindchange==='region'){el.tabIndex=0;el.setAttribute('role','button');el.onclick=()=>act('region',el);}
 if(node.tag==='wx-input'||node.tag==='wx-textarea'){el.value=attrs.value||'';el.placeholder=attrs.placeholder||'';if(attrs.maxlength)el.maxLength=Number(attrs.maxlength);el.oninput=()=>updateAddressField(attrs['data-key'],el.value);}
 if(node.tag==='wx-radio')el.onchange=()=>{selectedAddress=attrs.value;render();};
 if(node.tag==='wx-icon' && ['info','success'].includes(attrs.type)){el.textContent=attrs.type==='success'?'✓':'ⓘ';el.style.color=attrs.color||'#356447';el.setAttribute('aria-hidden','true');}
 for(const [key,value] of Object.entries(attrs)){
  if(value==null||value===false)continue;
  if(key==='src'&&el.tagName==='IMG'){let src=String(value);if(src.startsWith('/assets/'))el.src='.'+src;else if(/^\.{1,2}\/[\w./-]+\.(?:png|jpg|webp|svg)$/.test(src)){
   const source=new URL('/pages/'+pageSources[routes[current]],'https://offline.invalid');const image=new URL(src,source);
   if(image.pathname.startsWith('/pages/'))el.src='./assets'+image.pathname;
  }}
  else if(key==='mode')el.dataset.mode=value;
  else if(key==='disabled')el.disabled=true;
  else if(['role','class','style','id'].includes(key)||key.startsWith('data-'))el.setAttribute(key,value);
  else if(key.startsWith('aria'))el.setAttribute(key.replace(/[A-Z]/g,l=>'-'+l.toLowerCase()),value);
 }
 if(node.tag==='wx-navigator'&&typeof attrs.url==='string'&&attrs.url.startsWith('/pages/vegetable-gifts/index?tier=')){
  const tier=new URL(attrs.url,location.origin).searchParams.get('tier'),gift=window.previewGifts.entries().find(item=>item.tier===tier);
  if(gift){el.setAttribute('role','link');el.tabIndex=0;el.onclick=()=>route(gift.route);el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();route(gift.route);}};}
 }
 const action=attrs.catchtap||attrs.bindtap;
 if(action){el.onclick=e=>{e.stopPropagation();act(action,el);};if(el.tagName!=='BUTTON'&&!['stopDetailTap','ignoreTap','closeSkuDetail'].includes(action)){el.tabIndex=0;el.addEventListener('keydown',e=>{if(e.target===el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();el.click();}});}}
 for(const child of node.children||[])el.append(element(child));
 return el;
}
function render(){
 document.documentElement.dataset.route=current;
 const page=routes[current], config=pageConfigs[page]||{};const sheet=document.querySelector('#sheet');if(sheet.getAttribute('href')!==page+'.css')sheet.href=page+'.css';
 const nav=document.querySelector('#native-nav');nav.hidden=config.navigationStyle==='custom';nav.querySelector('span').textContent=config.navigationBarTitleText||'小满农场';nav.querySelector('button').onclick=back;
 const detail={icon:selectedMessage.icon,kind:selectedMessage.id,category:selectedMessage.category,title:selectedMessage.text,message:selectedMessage.summary,details:[]};
 const fixture=window.previewGifts,items=fixture.entries(),item=items.find(row=>row.route===current);
 const savedAddresses=addressRows();if(!savedAddresses.some(row=>row.id===selectedAddress))selectedAddress=savedAddresses.find(row=>row.primary)?.id||savedAddresses[0]?.id||'';
 const selected=item?fixture.selection(item.tier):[],giftData=current==='mpGifts'?{items,streak:4}:item?{item,portions:item.portions,days:item.days,selected,choices:fixture.choices.map(name=>({name,count:selected.filter(value=>value===name).length})),addressId:selectedAddress,addresses:savedAddresses}:{};
 const template=pageSources[page];
 document.querySelector('#page').replaceChildren(element($gwx('./pages/'+template+'.wxml')({...data,...giftData,...(current==='mpAddresses'?addressData():{}),loading:current==='mpEntry',detail,createdAtDisplay:selectedMessage.dateDisplay+' '+selectedMessage.time,target:true,targetLabel:selectedMessage.id==='order'?'查看订单':'查看菜园'})));
 parent.postMessage({nativeReady:current},location.origin);
}
addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(routes[id]&&id!==current){data.detailSku=null;route(id,false);}});
render();
