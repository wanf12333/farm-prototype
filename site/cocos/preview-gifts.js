// Local fixtures used by both preview frames. Values never leave this browser.
(() => {
  const choices = ['大白菜', '白萝卜', '红萝卜'];
  const catalog = [
    ['day5', 'mpGift5', 5, 1, '任选一种', 'available'],
    ['day15', 'mpGift15', 15, 2, '任选两种', 'available'],
    ['day30', 'mpGift30', 30, 3, '三种各一株', 'locked'],
    ['radish', 'mpGiftLegacy', 0, 0, '白萝卜 1 根', 'pending'],
  ];
  const status = { available:'可领取', locked:'尚未解锁', pending:'待农场发货', shipped:'已寄出', received:'已收货' };
  const read = (key) => { try { return JSON.parse(localStorage.getItem('preview.fresh.'+key)); } catch { return null; } };
  const save = (key,value) => localStorage.setItem('preview.fresh.'+key,JSON.stringify(value));
  function entries() {
    return catalog.map(([tier,route,days,portions,title,initial]) => {
      const saved=read(tier), claimed=initial==='available' && valid(saved,portions);
      const state=claimed?'pending':initial;
      return {tier,route,days,portions,state,statusText:status[state],
        label:claimed?saved.map(name=>name+' 1 株').join('、'):title,
        requirement:days?'连续签到并完成全部每日任务 '+days+' 天':'原等级礼包 · Lv.5',
        ...(days?{}:{level:5,estimatedHours:3})};
    });
  }
  function valid(list,count) {
    return Array.isArray(list) && list.length===count && new Set(list).size===count && list.every(v=>choices.includes(v));
  }
  function selection(tier) {
    const item=entries().find(row=>row.tier===tier);
    if(!item)return [];
    if(item.portions===choices.length)return [...choices];
    const list=read('selection.'+tier);
    return Array.isArray(list)?choices.filter(v=>list.includes(v)).slice(0,item.portions):[];
  }
  function select(tier,values) {
    const item=entries().find(row=>row.tier===tier);
    if(item && Array.isArray(values))save('selection.'+tier,choices.filter(v=>values.includes(v)).slice(0,item.portions));
  }
  function claim(tier,values) {
    const item=entries().find(row=>row.tier===tier);
    if(item?.state!=='available'||!valid(values,item.portions))return false;
    save(tier,choices.filter(v=>values.includes(v)));
    return true;
  }
  window.previewGifts={choices,entries,selection,select,claim};
})();
