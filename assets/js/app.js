(function(){
  'use strict';

  var QI=window.QI,previewTimer=null;
  function byId(id){return document.getElementById(id);}
  function on(id,event,handler){var el=byId(id);if(el)el.addEventListener(event,handler);}
  function schedulePreview(){if(!QI.state.previewOpen)return;clearTimeout(previewTimer);previewTimer=setTimeout(QI.renderPreview,140);}

  function bindActions(){
    on('btn-new-quote','click',QI.newQuote);on('btn-new-folder','click',QI.newFolder);on('btn-add-item','click',QI.addItem);on('btn-add-group','click',QI.addGroup);on('btn-group-category','click',QI.groupByCategory);on('btn-save','click',QI.saveQuote);on('btn-preview','click',QI.togglePreview);on('btn-mobile-preview','click',QI.togglePreview);on('btn-share','click',QI.createShareLink);on('btn-copy-share','click',QI.copyDisplayedShareLink);on('btn-export-pdf','click',QI.exportPDF);on('btn-export-png','click',QI.exportPNG);on('btn-backup','click',QI.backupJSON);on('btn-import','click',QI.importJSON);on('btn-seal','click',QI.uploadSeal);
    on('btn-settings','click',QI.showSettings);on('btn-back-editor','click',QI.showEditor);on('btn-save-settings','click',QI.saveStudio);on('btn-new-studio','click',QI.newStudio);on('btn-duplicate-studio','click',QI.duplicateStudio);on('btn-delete-studio','click',QI.deleteStudio);
    on('btn-mobile-menu','click',function(){document.body.classList.contains('sidebar-open')?QI.closeSidebar():QI.openSidebar();});on('sidebar-scrim','click',QI.closeSidebar);
    on('studio-profile-select','change',function(event){QI.captureStudioForm();QI.fillStudioForm(event.target.value);});
    on('modal-overlay','click',function(event){if(event.target===event.currentTarget)QI.closeModal();});
  }

  function bindEditor(){
    on('f-hide-prices','change',function(event){
      var q=QI.getCurrentQuote();if(!q)return;
      q.hidePrices=event.target.checked;
      QI.renderPricing();QI.scheduleAutosave();schedulePreview();
    });
    on('btn-clear-prices','click',QI.clearPrices);
    document.querySelectorAll('.tab').forEach(function(tab){tab.addEventListener('click',function(){QI.switchTab(tab.dataset.tab);});});
    ['title','number','client','contact','date','expiry','desc','tax','discount','currency','notes','studio'].forEach(function(key){var el=byId('f-'+key);if(!el)return;el.addEventListener('input',function(){QI.captureCurrentForm();if(key==='title'){var title=el.value||'未命名报价';byId('quote-title-display').textContent=title;byId('mobile-title').textContent=title;}if(key==='tax'||key==='discount'||key==='currency'){QI.renderItems();QI.renderSummary();}QI.scheduleAutosave();schedulePreview();});});
    ['label','name','email','phone','web','addr','notes'].forEach(function(key){var field=byId('s-'+key);if(!field)return;field.addEventListener('input',function(){QI.captureStudioForm();QI.renderStudioOptions();QI.scheduleAutosave();schedulePreview();});});
  }

  QI.switchTab=function(name){document.querySelectorAll('.tab').forEach(function(tab){var active=tab.dataset.tab===name;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));});document.querySelectorAll('.tab-content').forEach(function(panel){panel.classList.toggle('active',panel.id==='tab-'+name);});if(name==='gantt')QI.renderGantt();if(name==='items'){QI.renderItems();QI.renderSummary();}};

  function bindLifecycle(){
    document.addEventListener('keydown',function(event){if(event.key==='Escape'){QI.closeModal();QI.closeSidebar();}if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();QI.saveQuote();}if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='n'){event.preventDefault();QI.newQuote();}});
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'&&!QI.state.sharedMode)QI.flushAutosave();});window.addEventListener('pagehide',function(){if(!QI.state.sharedMode)QI.flushAutosave();});
  }

  async function init(){
    QI.loadState();QI.initPreviewResize();
    if(QI.checkSharedView()){QI.refreshIcons();return;}
    bindActions();bindEditor();bindLifecycle();
    if(QI.state.quotes.length){QI.state.currentId=QI.state.quotes[0].id;QI.fillForm(QI.state.quotes[0]);QI.renderWorkspace();QI.setSaveStatus('saved');}else QI.newQuote();
    QI.renderStudioOptions();QI.refreshIcons();
  }

  document.addEventListener('DOMContentLoaded',init);
})();
