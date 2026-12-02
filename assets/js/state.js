(function(){
  'use strict';

  var QI=window.QI,CFG=QI.CONFIG;
  var autosaveTimer=null;

  QI.state={
    quotes:[],folders:[],studios:[],activeStudioId:null,currentId:null,
    colVis:{},palette:'warm',orientation:'portrait',previewOpen:false,sharedMode:false,
    dragSrcIdx:null,settingsStudioId:null,lastSavedAt:null
  };

  function readJSON(key,fallback){
    try{
      var raw=localStorage.getItem(key);
      return raw===null?fallback:JSON.parse(raw);
    }catch(error){return fallback;}
  }

  function normalizeStudio(studio,index){
    studio=studio&&typeof studio==='object'?studio:{};
    return{
      id:studio.id||QI.uid('s'),label:studio.label||studio.name||('工作室 '+(index+1)),
      name:studio.name||'Mog Design',email:studio.email||'',phone:studio.phone||'',web:studio.web||'',addr:studio.addr||'',
      notes:studio.notes||'付款方式：签约后预付 50%，交付后付清余款。\n报价有效期 30 天。'
    };
  }

  function normalizeQuote(q){
    q=q&&typeof q==='object'?q:{};
    if(!Array.isArray(q.items))q.items=[];
    q.items=q.items.map(function(item){
      if(item&&item.type==='group')return{type:'group',name:item.name||'分组标题'};
      item=item&&typeof item==='object'?item:{};
      var row={type:'item',name:item.name||'',cat:item.cat||QI.CATS[0],qty:item.qty==null?1:item.qty,price:item.price==null?0:item.price,start:item.start||'',end:item.end||'',note:item.note||''};
      if(QI.isThumbnail(item.thumbnail))row.thumbnail=item.thumbnail;
      return row;
    });
    q.id=q.id||QI.uid('q');q.title=q.title||'未命名报价';q.number=q.number||'';q.client=q.client||'';q.contact=q.contact||'';
    q.date=q.date||QI.localDate();q.expiry=q.expiry||'';q.desc=q.desc||'';q.tax=Number.isFinite(Number(q.tax))?Number(q.tax):3;
    q.discount=Number.isFinite(Number(q.discount))?Number(q.discount):0;q.currency=q.currency||'¥';q.notes=q.notes||'';q.folder=q.folder||null;
    q.pageTheme=QI.PAGE_THEMES[q.pageTheme]?q.pageTheme:'classic';q.layoutPreset=QI.DOCUMENT_PRESETS[q.layoutPreset]?q.layoutPreset:'classic';
    return q;
  }

  QI.loadState=function(){
    var state=QI.state,keys=CFG.keys;
    state.quotes=readJSON(keys.quotes,[]);if(!Array.isArray(state.quotes))state.quotes=[];state.quotes=state.quotes.map(normalizeQuote);
    state.folders=readJSON(keys.folders,[]);if(!Array.isArray(state.folders))state.folders=[];
    state.studios=readJSON(keys.studios,[]);if(!Array.isArray(state.studios))state.studios=[];
    if(!state.studios.length){
      var legacy=readJSON(keys.legacySettings,{});
      state.studios=[normalizeStudio(Object.assign({id:QI.uid('s'),label:legacy.name||'Mog Design'},legacy),0)];
    }else state.studios=state.studios.map(normalizeStudio);
    state.activeStudioId=localStorage.getItem(keys.activeStudio)||state.studios[0].id;
    if(!state.studios.some(function(s){return s.id===state.activeStudioId;}))state.activeStudioId=state.studios[0].id;
    state.settingsStudioId=state.activeStudioId;
    state.colVis=readJSON(keys.columns,{});if(!state.colVis||typeof state.colVis!=='object')state.colVis={};
    QI.COLUMNS.forEach(function(col){if(state.colVis[col.key]===undefined)state.colVis[col.key]=true;});
    state.palette=localStorage.getItem(keys.palette)||'warm';if(!QI.PALETTES[state.palette])state.palette='warm';
    state.orientation=localStorage.getItem(keys.orientation)||'portrait';if(state.orientation!=='landscape')state.orientation='portrait';
    state.quotes.forEach(function(q){if(!q.studioProfileId&&!q.studioSnapshot)q.studioProfileId=state.activeStudioId;});
  };

  QI.getCurrentQuote=function(){return QI.state.quotes.find(function(q){return q.id===QI.state.currentId;})||null;};
  QI.getStudio=function(id){return QI.state.studios.find(function(studio){return studio.id===id;})||null;};
  QI.getStudioForQuote=function(q){
    if(q&&q.studioSnapshot)return q.studioSnapshot;
    return QI.getStudio(q&&q.studioProfileId)||QI.getStudio(QI.state.activeStudioId)||QI.state.studios[0]||normalizeStudio({},0);
  };

  QI.setSaveStatus=function(status,message){
    var el=document.getElementById('save-status'),text=document.getElementById('save-status-text');
    if(el)el.dataset.state=status;if(text)text.textContent=message||({dirty:'有未保存更改',saving:'正在自动保存',saved:'已自动保存',error:'保存失败'}[status]||status);
  };

  QI.persistState=function(options){
    options=options||{};
    var state=QI.state,keys=CFG.keys;
    try{
      localStorage.setItem(keys.quotes,JSON.stringify(state.quotes));
      localStorage.setItem(keys.folders,JSON.stringify(state.folders));
      localStorage.setItem(keys.studios,JSON.stringify(state.studios));
      localStorage.setItem(keys.activeStudio,state.activeStudioId||'');
      localStorage.setItem(keys.columns,JSON.stringify(state.colVis));
      localStorage.setItem(keys.palette,state.palette);
      localStorage.setItem(keys.orientation,state.orientation);
      state.lastSavedAt=Date.now();QI.setSaveStatus('saved',options.manual?'已保存':'已自动保存');
      return true;
    }catch(error){
      QI.setSaveStatus('error','浏览器存储空间不足');
      if(QI.showAlert)QI.showAlert('保存失败','浏览器存储空间不足。签章图片可能过大，请先导出 JSON 备份，再移除较大的图片。');
      return false;
    }
  };

  QI.scheduleAutosave=function(){
    if(QI.state.sharedMode)return;
    QI.setSaveStatus('dirty');
    clearTimeout(autosaveTimer);
    autosaveTimer=setTimeout(function(){QI.flushAutosave();},CFG.autosaveDelay);
  };

  QI.flushAutosave=function(options){
    options=options||{};clearTimeout(autosaveTimer);autosaveTimer=null;
    QI.setSaveStatus('saving');
    if(typeof QI.captureCurrentForm==='function')QI.captureCurrentForm();
    return QI.persistState(options);
  };

  QI.cacheShortLink=function(longUrl,shortUrl){
    var cache=readJSON(CFG.keys.shortLinks,{});if(!cache||typeof cache!=='object')cache={};
    cache[longUrl]={url:shortUrl,at:Date.now()};
    try{localStorage.setItem(CFG.keys.shortLinks,JSON.stringify(cache));}catch(error){}
  };
  QI.getCachedShortLink=function(longUrl){
    var cache=readJSON(CFG.keys.shortLinks,{}),entry=cache&&cache[longUrl];return entry&&entry.url||'';
  };
})();
