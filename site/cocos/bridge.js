'use strict';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function startPreview(){
  const cc=await System.import('cc');
  // The engine owns loading, asset retries and their on-screen feedback.
  // GitHub Pages may still be downloading the scene on a cold visit.
  while(true){
    const type=cc.js.getClassByName('CoinFarmScene');
    const active=type&&cc.director.getScene()?.getComponentInChildren(type);
    if(active?.startupComplete&&!active.loadingLayer)break;
    await delay(250);
  }
  const {qa,s,remote,farmApi,perform,CROPS,daily,achievements,atlas,rewards}=await makePreview();
  window.farmPreviewGift=async (tier, vegetables)=>{
    const entry=window.previewGifts.entries().find(row=>row.tier===tier);
    if(!entry)throw Error('礼包不存在');
    window.previewGifts.select(tier,vegetables);
    parent.postMessage({giftRoute:entry.route},location.origin);
  };
  const empty=async()=>({items:[],nextCursor:null});
  const inventory=remote.inventory.items;
  inventory.push({itemCode:'fertilizer',quantity:'2'});
  remote.catalog.fertilizer={itemCode:'fertilizer',priceCoins:'100',coinPrice:'100',name:'普通肥料'};
  let packs=2;
  const used=new Set(), now=Date.now();
  function growing(i,crop='wheat',ms=165000){
    Object.assign(s.state.plots[i],{crop,locked:false,watered:false,plantedAt:Date.now()-60000,readyAt:Date.now()+ms});
    used.delete(i);
  }
  growing(3);growing(4,'carrot',-1000);
  s.state.seeds.wheat=4;s.state.seeds.tomato=2;s.state.produce.carrot=12;s.state.produce.wheat=8;
  s.state.coins=4320;remote.coinBalance='4320';remote.refresh=async()=>s.state;
  remote.refreshTasks=async()=>remote.growthTasks;remote.readHarvestDaily=async()=>structuredClone(daily);
  remote.claimHarvestDaily=async(day,target)=>{
    const tier=daily.tiers.find(t=>t.target===target&&!t.claimed&&daily.harvestCount>=target);
    if(!tier)throw Error('该档奖励暂不可领取');tier.claimed=true;packs+=tier.fertilizer;
    return {businessDate:day,target,fertilizer:tier.fertilizer,revision:8};
  };
  remote.readHarvestRanking=async()=>({entries:[['carrot',285],['wheat',207],['tomato',119]].map(([code,count])=>({cropCode:code,name:CROPS[code].name,count:String(count)}))});
  remote.readCropAtlas=async()=>structuredClone(atlas);remote.readFarmAchievements=async()=>structuredClone(achievements);
  remote.claimAtlasTier=async target=>{const t=atlas.tiers.find(x=>x.target===target);if(!t||t.claimed||target>5)throw Error('暂不可领');t.claimed=true;return t;};
  remote.claimFarmAchievement=async(metric,target)=>{const g=achievements.groups.find(x=>x.metric===metric),t=g?.tiers.find(x=>x.target===target);if(!t||t.claimed||+target>+g.progress)throw Error('暂不可领');t.claimed=true;return {metric,target,rewards:t.rewards};};
  remote.fertilizerState=i=>({quantity:packs,used:used.has(i),eligible:!used.has(i)&&packs>0,canBuy:packs===0&&!used.has(i),reason:used.has(i)?'本轮已施肥':'消耗1包肥料'});
  remote.careHints=i=>i===3&&!s.state.plots[i].watered?[{action:'water',anomalyCode:'drought',hint:'需要浇水'}]:[];
  remote.sellAmount=code=>String((s.state.produce[code]||0)*(code==='wheat'?6:2));
  remote.batchSaleQuote=()=>Object.entries(s.state.produce).filter(([,n])=>n>0).map(([code,n])=>({itemCode:'produce_'+code,name:CROPS[code].name,quantity:String(n),expectedAmount:remote.sellAmount(code)}));
  remote.batchSaleAvailable=async()=>remote.batchSaleQuote().length>0;
  remote.act=async a=>{
    const p=s.state.plots[a.plot];
    if(a.type==='buyFertilizer'){const q=a.quantity,cost=q*100;if(!Number.isInteger(q)||q<1||cost>s.state.coins)throw Error('金币不足');s.state.coins-=cost;remote.coinBalance=String(s.state.coins);packs+=q;inventory.find(i=>i.itemCode==='fertilizer').quantity=String(packs);return {quantity:String(q),amount:String(cost)};}
    if(a.type==='signin'){if(qa.claimed)throw Error('今日已签到');qa.claimed=true;return {reward:rewards[2]};}
    if(a.type==='fertilize'){if(!p?.crop||!packs||used.has(a.plot))throw Error('暂不可施肥');used.add(a.plot);packs--;inventory.find(i=>i.itemCode==='fertilizer').quantity=String(packs);p.readyAt=Math.max(Date.now()+1000,p.readyAt-30000);s.onRemoteSnapshot(s.state);return {plotSlotNo:a.plot+1};}
    if(a.type==='sellAll'){let sum=0;for(const item of a.items){const code=item.itemCode.replace(/^produce_/,'');sum+=Number(remote.sellAmount(code));s.state.produce[code]=0;}s.state.coins+=sum;remote.coinBalance=String(s.state.coins);return {items:a.items,amount:String(sum),revision:8};}
    const r=perform(s.state,a,Date.now());if(!r.ok)throw Error(r.message||'暂不能执行');s.state=remote.state=r.game;remote.coinBalance=String(r.game.coins);s.onRemoteSnapshot(r.game);return {cropCode:a.crop,plotSlotNo:a.plot+1};
  };
  const gardenLayout=farmApi.layout.bind(farmApi);
  farmApi.layout=async(...args)=>{const layout=await gardenLayout(...args);layout.beds[1].planting={plantingId:'preview-leaf',cropId:'crop-0',cropName:'小白菜',cumulativeActualQuantityKg:'0.000',harvestBatchCount:0,plantingState:'planted',status:'growing',plantedAt:new Date(now-86400000*4).toISOString()};return layout;};
  const advice={id:'preview-care',service:'water',realPlantingId:'preview-leaf',farmId:'qa-garden',effectiveStatus:'offered',status:'offered',createdAt:new Date(now).toISOString()};
  const {adoptionSkus}=await import('./preview-adoption.js');
  Object.assign(farmApi,{advisories:async()=>({items:[advice]}),firstCycleOffer:async()=>({offer:null}),skus:async type=>({items:type==='adoption'?adoptionSkus:[],nextCursor:null}),notificationBox:empty,friendActivity:empty,friendBlocks:empty,friendCards:empty,
    bootstrap:async()=>({supportedFeatures:['friends.basic']}), friends:async()=>({items:[['f1','果果',12],['f2','小芽',7]].map(([playerId,nickname,level])=>({playerId,nickname,level,canVisit:true,coinBalance:'5180',canSteal:true,canHelp:true}))}),
    cropKnowledge:async id=>({crop:{id},images:[]}),playerMe:async()=>({player:{nickname:'小满',displayName:'小满',avatarUrl:null}})});
  advice.expiresAt=new Date(now+86400000).toISOString();
  farmApi.careQuote=async()=>({grossAmountFen:'200',appliedDiamonds:'0',payableAmountFen:'200'});
  farmApi.farmLandLocation=async farmId=>({farmId,bindingState:'bound',units:[{code:'A-01',areaM2:'10'}],confirmedAt:null});
  const readFarms=farmApi.farms;farmApi.farms=async()=>{const result=await readFarms();for(const row of result.items)row.contractAreaM2='10';return result;};
  const friends=await System.import('chunks:///_virtual/FarmFriends.ts');
  s.openFriendsPanel=(_id,visitors=false)=>{s.close();s.modal='friends';s.friendsScope={actor:farmApi.actorId,generation:farmApi.generation,revision:s.launchRevision};const host=s.friendsHost(s.friendsScope);(visitors?friends.renderVisitorBook:friends.renderFriendsPanel)(host,s.friendsApi());};
  const pending=()=>{s.realPendingScope=[farmApi.base,farmApi.actorId,farmApi.generation].join('|');s.realPendingChecked=true;s.realPendingSummary={unreadMessages:0,pendingAdvisories:1,messageIds:[],advisoryIds:['preview-'+Date.now()],advisoryPreview:'小白菜 · 浇水建议'};s.__previewPending=true;try{s.offerRealPendingMessages();}finally{s.__previewPending=false;}};

  remote.catalog.fertilizer.price='100';
  remote.catalog.fertilizer.quantity='1';
  const businessDate=daily.businessDate;
  const task=(id,title,overrides)=>({taskInstanceId:id,taskCode:id,title,cycle:'daily',businessDate,state:'in_progress',goal:'3',progress:'1',coinReward:'10',experienceReward:'8',claimed:false,claimable:false,...overrides});
  remote.growthTasks.cards=[task('preview-main','播种胡萝卜',{cycle:'once',journey:{chapter:1,order:1,action:'plant',cropCode:'carrot'}}),task('daily_plant','每日种植',{goal:'6',progress:'6',state:'completed',claimable:true,experienceReward:'10'}),task('daily_cure','每日有效照料',{experienceReward:'10'}),task('daily_harvest','每日收获',{progress:'3',state:'completed',claimable:true,experienceReward:'20'}),task('daily_fertilizer_harvest','收获 6 块地',{goal:'6',progress:'3',fertilizerReward:1,experienceReward:'0'}),task('daily_fertilizer_sell','出售 20 份收成',{goal:'20',progress:'0',fertilizerReward:1,experienceReward:'0'})];
  remote.claimTask=async id=>{const c=remote.growthTasks.cards.find(t=>t.taskInstanceId===id);if(!c?.claimable||c.claimed)throw Error('暂不可领取');c.claimed=true;c.claimable=false;return {experienceReward:c.experienceReward,coinReward:c.coinReward};};
  const share=s.prepareShare.bind(s);
  s.prepareShare=async input=>{
    const old=window.wx;
    window.wx={...old,createCanvas(){const c=document.createElement('canvas');c.toTempFilePath=({success})=>success({tempFilePath:c.toDataURL('image/png')});return c;},shareAppMessage:()=>s.toast('请在微信小游戏内发送分享')};
    try{await share(input);}finally{if(old)window.wx=old;else delete window.wx;}
  };
  farmApi.createShareContent=async()=>({shareId:'preview1234',snapshot:{kind:'farm',copyTitle:'来小满的温室坐坐',copyDescription:'这一季，一起种菜。',crops:[{cropName:'小麦',plotCount:1}]}});
  farmApi.firstEntryRewardOffer=async()=>({offer:null});
  const order={orderId:'preview-order',animal:'squirrel',riddle:'我长着橙色的尖尾巴，藏在土里，咬一口脆甜。',offerCoins:'2000',feedback:null,rewardCoins:'0'};
  let orderStatus='offered';
  remote.hasAnimalIntent=()=>false;
  remote.readAnimalOrder=async()=>({status:orderStatus,order:orderStatus==='cooldown'?null:order,nextOfferAt:new Date(Date.now()+35000).toISOString()});
  remote.exchangeAnimalOrder=async req=>{if(req.itemCode){const crop=req.itemCode.replace('produce_','');if(orderStatus!=='offered'||!(s.state.produce[crop]>0))throw Error('库存不足');s.state.produce[crop]--;order.rewardCoins=crop==='carrot'?'2000':'0';order.feedback=crop==='carrot'?'答对了，是胡萝卜！':'这不是我想要的，不过也谢谢你。';orderStatus=crop==='carrot'?'reward':'cooldown';return {kind:'submit',...order};}if(orderStatus!=='reward')throw Error('暂不可领');orderStatus='cooldown';s.state.coins+=2000;remote.coinBalance=String(s.state.coins);return {kind:'claim',...order};};
  Object.assign(farmApi,{renewalOptions:empty,plantingTimeline:empty,plantingPhotos:empty,photoAllowance:async()=>({remaining:1}),firstCycleOffer:async()=>({offer:{mode:'flexible',areaM2:'10',priceFen:'14900'}}),harvestOptions:async()=>({canRequest:false,reasonCode:'no_open_window',minIntervalDays:null,eligibleStages:[],openWindow:null,pendingRequest:null})});
  remote.refreshExchangeWallet=async()=>false;
  remote.exchangeStatus=()=>({options:{available:false,unavailableReason:'NOT_CONFIGURED'},coinBalance:remote.coinBalance,maxWholeDiamonds:'0'});
  farmApi.harvestSeedAtlas=async()=>({entries:atlas.entries.filter(c=>c.discovered).slice(0,3)});
  farmApi.playerMe=async()=>({player:{nickname:'小满',avatarUrl:null,version:1,capabilities:{'player.profile.update':true,'uploads.avatar':true}}});
  const view=s.realView;
  const actions={
    game:['游戏农场',()=>{}],menu:['农场菜单',()=>s.openFarmMenu()],profile:['农场信息',()=>s.openGrowth()],collect:['收集奖励',()=>s.openHarvestCollection()],sign:['每日签到',()=>s.openSign()],
    shop:['种子商店',()=>s.openWarehouse()],fert:['肥料商店',()=>s.openWarehouse(false,false,true)],stock:['收成仓库',()=>s.openWarehouse(false,true)],
    seedpick:['空地选种',()=>s.openBedSeeds(0)],fertAction:['地块施肥',()=>{if(!s.state.plots[3].crop||s.state.plots[3].readyAt<Date.now())growing(3);s.render();s.openCropDetail(3);}],
    harvest:['成熟地块',()=>{growing(4,'carrot',-1000);s.render();s.openCropDetail(4);}],locked:['未开放地块',()=>s.openLockedPlot(7,true)],
    tasks:['田园任务',()=>s.openTasks()],achieve:['农场成就',()=>s.openCropAchievements()],atlas:['作物图鉴',()=>s.openCropAchievements(true)],friends:['好友',()=>s.openFriendsPanel()],

    share:['分享菜园',()=>s.prepareShare({type:'farm'})],animal:['动物委托',async()=>{s.animalPage=await remote.readAnimalOrder();s.animalScope=farmApi.actorId+'|'+farmApi.generation;s.tapChairAnimal('squirrel');}],gain:['获得奖励',()=>s.showGainItems([{kind:'coin',name:'金币',value:'30'},{kind:'fertilizer',name:'普通肥料',value:'1 包'}])],
    personal:['个人资料',()=>s.openPlayerProfile()],visitors:['访客记录',()=>s.openFriendsPanel(undefined,true)],quality:['品质种子',()=>s.openQualitySeedShelf()],rename:['农场改名',()=>s.renameFarm()],
    manual:['新手教学',()=>s.replayTutorial()],realPending:['真实农场提醒',pending],
    real:['真实农场',()=>{}],rBed:['空地选作物',()=>view.bedDetails(view.beds[0])],rPlanted:['已种地块',()=>view.bedDetails(view.beds[1])],
    rGarden:['我的菜园',()=>view.farmPicker()],rRights:['菜园权益',()=>view.gardenRights()],rPlantings:['种植记录',()=>view.plantings()],rTasks:['农事待办',()=>view.tasks()],

    wallet:['钻石钱包',()=>view.walletFromGame()],ledger:['钱包记录',()=>view.walletServices()],
    rServices:['农场服务',()=>view.services()],rHostStatus:['当前菜园托管',()=>view.hostingStatus()],rHost:['托管套餐',()=>view.hostingPlans()],rLand:['认养套餐（小游戏）',()=>view.landCatalog()],
    rSeedQuote:['播种安排',()=>view.seedQuote(view.beds[0],{cropId:'crop-0',name:'小白菜'})],rPhoto:['农场实拍',()=>view.photos(view.beds[1])],rLog:['农事日志',()=>view.timeline(view.beds[1])],rHarvest:['采收进度',()=>view.harvestInfo(view.beds[1])],rWater:['浇水建议',()=>view.care(advice)],
    rKnowledge:['作物科普',()=>view.cropKnowledge(view.beds[0],{cropId:'crop-0',name:'小白菜'})],rProgress:['服务进度',()=>view.serviceProgress(view.beds[1])],rGuide:['真实农场指南',()=>view.openRealFarmGuide()]
  };
  const aliases={grow:'fertAction',water:'fertAction',bug:'fertAction',garden:'rGarden',plantings:'rPlantings',work:'rTasks',sci:'rKnowledge'};
  const realIds=Object.keys(actions).slice(Object.keys(actions).indexOf('real'));
  async function go(raw){
    for(let i=0;i<400&&(s.farmTransition||s.loadingLayer);i++)await delay(25);
    if(s.farmTransition||s.loadingLayer)throw Error('农场还在切换，请稍后再选');
    const id=aliases[raw]||raw;if(!actions[id])throw Error('该链接未登记。请在界面目录中选择，或点击游戏内入口。');
    if(s.tutorialActive){s.tutorialActive=false;s.setOnboarding(20);s.tutorialLayer.active=false;s.state=remote.state;s.clearGuide();}
    s.close(true);const real=realIds.includes(id);
    if(real!==s.realMode){await s.setFarmMode(real);for(let i=0;i<120&&s.loadingLayer;i++)await delay(20);}
    if(real&&(id!=='real'||!view.onboarding)){view.onboarding?.destroy();view.onboarding=null;view.livePanel=null;view.dialogVersion++;for(const n of [...view.overlay.children]){n.removeFromParent();n.destroy();}view.render();}
    if(id==='real'&&!view.onboarding&&view.guideFinished&&!view.guideFinished())await view.show();
    await actions[id][1]();return id;
  }
  function inspect(){
    const scope=s.realMode?(view.onboarding?.overlay??(view.overlay.children.length?view.overlay:view.scene)):(s.overlay.children.length?s.overlay:s.hud);
    const items=[];
    function visit(n,p){if(!n.activeInHierarchy)return;const l=n.getComponent(cc.Label);if(l)items.push({path:p,text:l.string,size:l.fontSize,x:n.position.x,y:n.position.y,node:n,label:l});const counts=new Map();for(const child of n.children){const seq=counts.get(child.name)||0;counts.set(child.name,seq+1);visit(child,p+'/'+child.name+':'+seq);}}
    visit(scope,scope.name);return items;
  }
  let preferences={};try{preferences=JSON.parse(localStorage.getItem('farm.ui.preview.edits.v1')||'{}')||{};}catch{}
  const panelKeys=new WeakMap();
  const screenKey=()=>{
    if(!s.realMode)return 'game:'+(s.modal||'hud');
    const panel=view.overlay.children.at(-1);if(!panel)return 'real:菜园';
    if(!panelKeys.has(panel))panelKeys.set(panel,'real:'+panel.name+':'+(inspect().find(row=>row.text&&row.text!=='×')?.text||''));
    return panelKeys.get(panel);
  };
  function apply(row,v){if(v.text!==undefined&&row.label.string!==v.text)row.label.string=v.text;if(v.size!==undefined&&row.label.fontSize!==v.size)row.label.fontSize=v.size;if((v.x!==undefined&&v.x!==row.node.position.x)||(v.y!==undefined&&v.y!==row.node.position.y))row.node.setPosition(v.x??row.node.position.x,v.y??row.node.position.y,row.node.position.z);}
  function edit(path,change){const key=screenKey();const row=inspect().find(r=>r.path===path);if(!row)throw Error('请重新读取当前界面');const group=preferences[key]||={};group[path]={...group[path],...change};apply(row,change);localStorage.setItem('farm.ui.preview.edits.v1',JSON.stringify(preferences));}
  const restore=()=>{if(!Object.keys(preferences).length)return;const group=preferences[screenKey()];if(group)for(const row of inspect())if(group[row.path])apply(row,group[row.path]);};
  s.render();window.farmPreview={go,edit,restore,list:()=>Object.entries(actions).map(([id,[title]])=>({id,title,real:realIds.includes(id)})),inspect:()=>inspect().map(({node,label,...row})=>row),preferences,reset:()=>{localStorage.removeItem('farm.ui.preview.edits.v1');location.reload();}};
  const observe=setInterval(restore,600);addEventListener('pagehide',()=>clearInterval(observe),{once:true});parent.postMessage('farm-preview-ready',location.origin);
}
startPreview().catch(e=>{window.previewFailure=e.message;console.error(e);parent.postMessage({farmPreviewError:e.message},location.origin);});
