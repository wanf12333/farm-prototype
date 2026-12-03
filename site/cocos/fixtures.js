async function makePreview(){
    const cc=await System.import('cc');
    const {ServerCoinSession}=await System.import('chunks:///_virtual/ServerCoinSession.ts');
    const {CROPS,perform}=await System.import('chunks:///_virtual/FarmState.ts');
    const {farmApi}=await System.import('chunks:///_virtual/FarmNetwork.ts');
    const {progressionView}=await System.import('chunks:///_virtual/FarmApi.ts');
    const s=cc.director.getScene().getComponentInChildren(cc.js.getClassByName('CoinFarmScene'));
    const qa=window.qa={cc,s};
    qa.walk=n=>!n.activeInHierarchy?[]:[n,...n.children.flatMap(qa.walk)];
    qa.find=name=>(s.modal&&qa.walk(s.overlay).find(n=>n.name===name))||qa.walk(cc.director.getScene()).find(n=>n.name===name);
    qa.labels=()=>qa.walk(cc.director.getScene()).map(n=>n.getComponent(cc.Label)?.string).filter(Boolean);
    qa.pointNode=(n, local=new cc.Vec3())=>{
      if(!n||!cc.isValid(n))throw Error('Node is absent');
      const p=n.getComponent(cc.UITransform).convertToWorldSpaceAR(new cc.Vec3(local.x,local.y,local.z??0)),camera=cc.director.root.batcher2D.getFirstRenderCamera(n),
        pos=camera.worldToScreen(new cc.Vec3(),p),canvas=document.querySelector('canvas'),r=canvas.getBoundingClientRect();
      return {x:r.left+pos.x/canvas.width*r.width,y:r.bottom-pos.y/canvas.height*r.height};
    };
    qa.point=name=>{const n=qa.find(name);if(!n)throw Error('No node '+name+' in '+s.modal+' : '+qa.labels().slice(-20).join(' / '));return qa.pointNode(n);};
    s.close(true);s.setOnboarding(20);s.tutorialActive=false;
    const remote=new ServerCoinSession(()=>{},()=>{});
    const cropCodes=Object.keys(CROPS);
    const crops=cropCodes.map(code=>({code,name:CROPS[code].name,seedItemCode:'seed_'+code,harvestItemCode:'produce_'+code,growthDurationSec:CROPS[code].seconds,seedPrice:String(CROPS[code].cost),harvestSellPrice:'2',careHints:[]}));
    const game=s.state;
    game.xp=2200;game.coins=200;for(const id of Object.keys(game.seeds))game.seeds[id]=0;game.seeds.carrot=3;
    for(const p of game.plots)Object.assign(p,{locked:false,crop:null,watered:false,plantedAt:0,readyAt:0});
    s.selected='carrot';s.plantSelection=false;
    s.remote=remote;remote.state=game;remote.catalog={crops};remote.inventory={items:[{itemCode:'seed_carrot',quantity:'3'}]};
    remote.ready=true;remote.coinBalance='200';remote.diamonds='20';
    remote.progression=progressionView({state:'ready',level:8,ruleVersion:1,totalExperience:'2200',currentLevelThreshold:'2200',nextLevelThreshold:'3400',experienceToNextLevel:'1200',totalHarvestCount:'0',levelThresholds:['0','20','50','180','400','800','1400','2200','3400'],unlocks:crops.map(c=>({kind:'crop',code:c.code,minLevel:1,unlocked:true}))});
    remote.growthTasks={state:'ready',serverTime:new Date().toISOString(),cards:[]};
    remote.collection={configured:true,enabled:true,unlocked:true,minLevel:8,configVersion:1,rareCropCodes:['starlight_flower'],
      treasure:{progress:10,target:10,nextRoundId:1,availableCount:1,reward:{cropCode:'starlight_flower',seedItemCode:'seed_starlight_flower',quantity:'1'}},
      drop:{missCount:0,pityThreshold:20,probabilityBps:500,reward:{cropCode:'starlight_flower',seedItemCode:'seed_starlight_flower',quantity:'1'}},atlas:[],offers:[]};
    remote.refreshCollection=async()=>remote.collection;remote.tickCare=()=>{};remote.refreshCheckinBadge=()=>{};
    remote.hasPendingCollection=()=>false;remote.takeCollectionFeedback=()=>({items:[],discoveries:[]});
    remote.hasPendingOperation=()=>false;
    remote.pendingOperationKind=()=>null;

{  const {farmApi}=await System.import('chunks:///_virtual/FarmNetwork.ts'),{ServerFarmView}=await System.import('chunks:///_virtual/ServerFarmView.ts'),s=qa.s;
  Object.defineProperty(farmApi,'authenticated',{value:true,configurable:true});Object.defineProperty(farmApi,'admitted',{value:true,configurable:true});
  const farmId='qa-garden',garden={farmId,farmCode:'菜园1',farmName:'春禾小院',areaM2:'10',bedCount:4};
  const empty=async()=>({items:[],nextCursor:null});
  Object.assign(farmApi,{farms:async()=>({items:[garden]}),wallet:async()=>({accounts:[{currency:'coin',available:'200',frozen:'0'},{currency:'diamond',available:'0',frozen:'0'}]}),
   hostingEntitlements:async()=>[],advisories:empty,farmTasks:empty,workorderNotifications:empty,firstCycleAdoption:async()=>({experience:null}),
   plantableCrops:async()=>({items:['小白菜','红菜苔','菠菜','蒜苗'].map((name,i)=>({cropId:'crop-'+i,name}))}),
   layout:async()=>({beds:Array.from({length:4},(_,i)=>({bedId:'bed-'+i,bedCode:'No.'+(i+1),areaM2:'2.5'})),pendingSeedBedIds:[]}),
   farmNaming:async()=>({farmId,adoptionId:'qa-adoption',name:garden.farmName,version:1,canRename:false}),
   realFarmGuideCompletion:async()=>({finished:localStorage.getItem('preview.real-guide.finished.'+farmApi.actorId)==='yes'}),
   finishRealFarmGuide:async()=>{localStorage.setItem('preview.real-guide.finished.'+farmApi.actorId,'yes');return {finished:true};},
   markRealFarmOnboardingSeen:async()=>({claimed:true}),
   realFarmGuideReward:async()=>({claimed:localStorage.getItem('preview.real-guide.reward')==='yes',diamonds:'50'}),
   claimRealFarmGuideReward:async()=>{localStorage.setItem('preview.real-guide.reward','yes');return {claimed:true,diamonds:'50'};},
   playerHouseholdDining:async()=>({householdDining:null,version:1}),
   updateHouseholdDining:async(value,version)=>({householdDining:value,version:version+1}),adoptionUpgradeState:async()=>({eligible:false,request:null,currentAreaM2:'10',targets:[]})});
  const view=new ServerFarmView({...s.realView.host,coin:()=>s.remote});s.realView=view;
  for(const suffix of ['comparison','onboarding.v2.seen','onboarding.v2.synced','planting.'+farmId])localStorage.setItem(view.guideStorage(suffix),'done');}
s.hudProfile={scope:s.onboardingKey()+'|'+farmApi.generation,url:null,retryAt:Infinity};s.setOnboarding(20);s.foreground=true;s.remoteSnapshotScope={session:remote,actor:farmApi.actorId,generation:farmApi.generation};
  const coins=['20','30','30','50','50','80','100'], seeds=['seed_carrot','seed_wheat','fertilizer','seed_carrot','seed_wheat','fertilizer','fertilizer'];
  const rewards=coins.map((coins,i)=>({coins,items:[{itemCode:seeds[i],quantity:['2','2','1','4','4','1','2'][i]}]}));
  qa.claimed=false;
  remote.checkinStatus=async()=>({businessDate:new Date(Date.now()+28800000).toISOString().slice(0,10),streakDays:3,eligible:!qa.claimed,claimStatus:qa.claimed?{code:'claimed',label:'已领取'}:{code:'claimable',label:'可领取'},todayReward:rewards[2],weekRewards:rewards});

const day=new Date(Date.now()+28800000).toISOString().slice(0,10);
   remote.readVegetableGifts=async()=>({level:null,activity:{date:day,streak:4,best:15,signed:!!qa.claimed,
       completed:remote.growthTasks.cards.filter(t=>t.cycle==='daily' && Number(t.progress)>=Number(t.goal)).length,total:remote.growthTasks.cards.filter(t=>t.cycle==='daily').length},items:[
       {tier:'day5',label:'任选一种',state:'available'},{tier:'day15',label:'任选两种',state:'available'},
       {tier:'day30',label:'三种各一株',state:'locked'},{tier:'radish',level:5,estimatedHours:3,label:'白萝卜 1 根',state:'pending'}]});
   const daily={businessDate:day,nextResetAt:new Date(Date.now()+3600000).toISOString(),earnedCoins:'1380',earnedExperience:'860',harvestCount:7,tiers:[{target:3,fertilizer:1,claimed:true},{target:6,fertilizer:3,claimed:false},{target:12,fertilizer:5,claimed:false}]};

const achievements={"groups":[{"metric":"sale_coins","title":"累计出售收入","unit":"金币","progress":"2431","tiers":[{"target":"100","badgeName":"开张大吉","claimed":true,"rewards":[{"kind":"coins","quantity":"10"}]},{"target":"1000","badgeName":"赶集能手","claimed":false,"rewards":[{"kind":"coins","quantity":"40"}]},{"target":"10000","badgeName":"金满粮仓","claimed":false,"rewards":[{"kind":"coins","quantity":"100"}]},{"target":"50000","badgeName":"田园商号","claimed":false,"rewards":[{"kind":"coins","quantity":"200"}]}]},{"metric":"harvest_quantity","title":"累计收获","unit":"份","progress":"198","tiers":[{"target":"20","badgeName":"第一筐收成","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"1"}]},{"target":"100","badgeName":"满载而归","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"2"}]},{"target":"500","badgeName":"五谷丰登","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"4"}]},{"target":"2000","badgeName":"丰收满仓","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"6"}]}]},{"metric":"plant_cycles","title":"累计播种","unit":"茬","progress":"0","tiers":[{"target":"5","badgeName":"初试春耕","claimed":false,"rewards":[{"kind":"coins","quantity":"10"}]},{"target":"30","badgeName":"田畦新绿","claimed":false,"rewards":[{"kind":"coins","quantity":"40"}]},{"target":"100","badgeName":"躬耕不辍","claimed":false,"rewards":[{"kind":"coins","quantity":"100"}]},{"target":"500","badgeName":"四季耕耘","claimed":false,"rewards":[{"kind":"coins","quantity":"200"}]}]},{"metric":"own_care","title":"有效照料自己的作物","unit":"次","progress":"0","tiers":[{"target":"3","badgeName":"护苗新手","claimed":false,"rewards":[{"kind":"coins","quantity":"10"}]},{"target":"15","badgeName":"晴雨相伴","claimed":false,"rewards":[{"kind":"coins","quantity":"40"}]},{"target":"60","badgeName":"田间妙手","claimed":false,"rewards":[{"kind":"coins","quantity":"100"}]},{"target":"200","badgeName":"庄稼守护者","claimed":false,"rewards":[{"kind":"coins","quantity":"200"}]}]},{"metric":"friend_help","title":"有效照料好友作物","unit":"次","progress":"0","tiers":[{"target":"1","badgeName":"举手之劳","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"1"}]},{"target":"5","badgeName":"隔篱相望","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"2"}]},{"target":"20","badgeName":"邻里好帮手","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"4"}]},{"target":"80","badgeName":"远近好乡亲","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"6"}]}]},{"metric":"checkin_days","title":"累计签到","unit":"天","progress":"5","tiers":[{"target":"3","badgeName":"三日之约","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"1"}]},{"target":"7","badgeName":"七日田记","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"2"}]},{"target":"30","badgeName":"满月相伴","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"4"}]},{"target":"90","badgeName":"一季农友","claimed":false,"rewards":[{"kind":"fertilizer","quantity":"6"}]}]}]};
  const fertilizer=qty=>({kind:'fertilizer',quantity:String(qty)});
  const seed=crop=>({kind:'seed',quantity:'2',cropCode:crop,itemCode:'seed_'+crop,name:CROPS[crop].name+'种子'});

  const codes=['carrot','wheat','tomato','corn','strawberry','sunflower','rose','lavender'];
  const atlas={entries:codes.map((code,i)=>({code,name:CROPS[code].name,discovered:i<5})),tiers:[
   {target:3,claimed:true,fertilizer:2,rewards:[fertilizer(2)]},
   {target:5,claimed:false,fertilizer:4,rewards:[fertilizer(4),seed('wheat')]},
   {target:8,claimed:false,fertilizer:6,rewards:[fertilizer(6),seed('tomato')]}
  ]};

return {qa,cc,s,remote,farmApi,perform,CROPS,daily,achievements,atlas,rewards};
}
