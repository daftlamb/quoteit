(function(){
  'use strict';

  var QI=window.QI;
  function icon(name){return '<i data-lucide="'+name+'"></i>';}
  QI.refreshIcons=function(){if(window.lucide)window.lucide.createIcons();};

  QI.closeModal=function(){
    var overlay=document.getElementById('modal-overlay');if(!overlay)return;
    overlay.classList.remove('show');setTimeout(function(){if(!overlay.classList.contains('show'))overlay.setAttribute('aria-hidden','true');},160);
  };
  QI.showModal=function(title,message,options){
    options=options||{};
    var overlay=document.getElementById('modal-overlay'),input=document.getElementById('modal-input'),select=document.getElementById('modal-select'),buttons=document.getElementById('modal-btns');
    document.getElementById('modal-title').textContent=title;document.getElementById('modal-msg').textContent=message||'';
    input.hidden=!options.input;select.hidden=!options.select;buttons.innerHTML='';
    input.onkeydown=null;
    if(options.input){
      input.value=options.value||'';input.placeholder=options.placeholder||'';
      input.onkeydown=function(event){if(event.key==='Enter'&&!event.isComposing){event.preventDefault();buttons.querySelector('.btn-primary').click();}};
    }
    if(options.select){select.innerHTML='';(options.select||[]).forEach(function(item){var opt=document.createElement('option');opt.value=item.value;opt.textContent=item.label;select.appendChild(opt);});}
    (options.buttons||[{label:'确认',primary:true}]).forEach(function(button){
      var el=document.createElement('button');el.type='button';el.className='btn '+(button.primary?'btn-primary':'btn-ghost');el.textContent=button.label;
      el.addEventListener('click',function(){var value=options.select?select.value:input.value;QI.closeModal();if(button.onClick)button.onClick(value);});buttons.appendChild(el);
    });
    overlay.removeAttribute('aria-hidden');overlay.classList.add('show');
    setTimeout(function(){if(!overlay.classList.contains('show'))return;if(options.input){input.focus();input.select();}else if(options.select)select.focus();else{var first=buttons.querySelector('button');if(first)first.focus();}},80);
  };
  QI.showAlert=function(title,message,callback){QI.showModal(title,message,{buttons:[{label:'确认',primary:true,onClick:callback}]});};
  QI.showConfirm=function(title,message,callback){QI.showModal(title,message,{buttons:[{label:'取消'},{label:'确认',primary:true,onClick:callback}]});};
  QI.showPrompt=function(title,message,placeholder,callback,value){QI.showModal(title,message,{input:true,placeholder:placeholder,value:value||'',buttons:[{label:'取消'},{label:'确认',primary:true,onClick:function(result){result=(result||'').trim();if(result)callback(result);}}]});};
  QI.showSelect=function(title,message,options,callback){QI.showModal(title,message,{select:options,buttons:[{label:'取消'},{label:'下一步',primary:true,onClick:callback}]});};

  var toastTimer=null;
  QI.showToast=function(message){var toast=document.getElementById('toast');clearTimeout(toastTimer);toast.textContent=message;toast.classList.add('show');toastTimer=setTimeout(function(){toast.classList.remove('show');},2200);};

  QI.openSidebar=function(){document.body.classList.add('sidebar-open');};
  QI.closeSidebar=function(){document.body.classList.remove('sidebar-open');};

  function bindRename(row,entry,key){
    function rename(event){
      if(event.target.closest('.item-del'))return;
      event.preventDefault();
      var isQuote=key==='title';
      QI.captureCurrentForm();
      QI.showPrompt(isQuote?'重命名文件':'重命名文件夹','',isQuote?'文件名称':'文件夹名称',function(name){
        entry[key]=name;
        row.querySelector('.item-name').textContent=name;
        if(isQuote&&entry===QI.getCurrentQuote()){
          document.getElementById('f-title').value=name;
          document.getElementById('quote-title-display').textContent=name;
          document.getElementById('mobile-title').textContent=name;
          if(QI.state.previewOpen)QI.renderPreview();
        }
        QI.flushAutosave({manual:true});
      },entry[key]);
    }
    row.addEventListener('dblclick',rename);
    row.addEventListener('contextmenu',rename);
  }

  QI.renderSidebar=function(){
    var state=QI.state,list=document.getElementById('quote-list');list.innerHTML='';
    state.quotes.filter(function(q){return !q.folder;}).forEach(function(q){list.appendChild(makeQuoteItem(q,18));});
    state.folders.forEach(function(folder){
      var row=document.createElement('div');row.className='sidebar-item';row.style.fontWeight='600';row.style.fontSize='12px';row.style.color='var(--text)';row.dataset.folderId=folder.id;
      row.innerHTML=icon('folder')+'<span class="item-name">'+QI.esc(folder.name)+'</span><span class="item-del" role="button" tabindex="0" aria-label="删除文件夹">×</span>';
      row.addEventListener('dragover',function(event){event.preventDefault();row.classList.add('drag-over');});
      row.addEventListener('dragleave',function(){row.classList.remove('drag-over');});
      row.addEventListener('drop',function(event){
        event.preventDefault();row.classList.remove('drag-over');var id=event.dataTransfer.getData('qid'),quote=state.quotes.find(function(item){return item.id===id;});
        if(quote){quote.folder=folder.id;QI.renderSidebar();QI.scheduleAutosave();}
      });
      row.querySelector('.item-del').addEventListener('click',function(event){event.stopPropagation();QI.deleteFolder(folder.id);});
      bindRename(row,folder,'name');
      list.appendChild(row);
      state.quotes.filter(function(q){return q.folder===folder.id;}).forEach(function(q){list.appendChild(makeQuoteItem(q,28));});
    });
    QI.refreshIcons();
  };

  QI.updateSidebarQuotes=function(){
    var quotes=new Map(QI.state.quotes.map(function(q){return[q.id,q];}));
    document.querySelectorAll('#quote-list [data-quote-id]').forEach(function(row){
      var q=quotes.get(row.dataset.quoteId);
      row.classList.toggle('active',q.id===QI.state.currentId);
      row.querySelector('.item-name').textContent=q.title||'未命名报价';
    });
  };

  function makeQuoteItem(quote,indent){
    var row=document.createElement('button');row.type='button';row.className='sidebar-item'+(quote.id===QI.state.currentId?' active':'');row.style.paddingLeft=indent+'px';row.draggable=true;
    row.dataset.quoteId=quote.id;
    row.innerHTML=icon('file-text')+'<span class="item-name">'+QI.esc(quote.title||'未命名报价')+'</span><span class="item-del" role="button" aria-label="删除报价单">×</span>';
    row.addEventListener('dragstart',function(event){event.dataTransfer.setData('qid',quote.id);row.style.opacity='.4';});row.addEventListener('dragend',function(){row.style.opacity='';});
    row.addEventListener('click',function(event){if(event.target.closest('.item-del')){QI.deleteQuote(quote.id);return;}QI.loadQuote(quote.id);QI.closeSidebar();});
    bindRename(row,quote,'title');
    return row;
  }

  QI.renderStudioOptions=function(){
    var quoteSelect=document.getElementById('f-studio'),profileSelect=document.getElementById('studio-profile-select'),state=QI.state,current=QI.getCurrentQuote();
    [quoteSelect,profileSelect].forEach(function(select){
      if(!select)return;var wanted=select===quoteSelect?(current&&current.studioProfileId||state.activeStudioId):(state.settingsStudioId||state.activeStudioId);select.innerHTML='';
      state.studios.forEach(function(studio){var option=document.createElement('option');option.value=studio.id;option.textContent=studio.label+(studio.id===state.activeStudioId?' (默认)':'');select.appendChild(option);});select.value=wanted;
    });
  };

  QI.fillStudioForm=function(id){
    var studio=QI.getStudio(id)||QI.state.studios[0];if(!studio)return;QI.state.settingsStudioId=studio.id;QI.renderStudioOptions();
    ['label','name','email','phone','web','addr','notes'].forEach(function(key){var field=document.getElementById('s-'+key);if(field)field.value=studio[key]||'';});
  };
  QI.captureStudioForm=function(){
    var studio=QI.getStudio(QI.state.settingsStudioId);if(!studio)return null;
    ['label','name','email','phone','web','addr','notes'].forEach(function(key){var field=document.getElementById('s-'+key);if(field)studio[key]=field.value.trim();});
    if(!studio.label)studio.label=studio.name||'未命名工作室';return studio;
  };
  QI.showSettings=function(){
    if(QI.state.sharedMode)return;QI.flushAutosave();document.getElementById('editor-view').hidden=true;document.getElementById('settings-view').hidden=false;
    QI.fillStudioForm(QI.state.settingsStudioId||QI.state.activeStudioId);QI.closeSidebar();
  };
  QI.showEditor=function(){var settings=document.getElementById('settings-view');if(!settings.hidden)QI.captureStudioForm();QI.flushAutosave();settings.hidden=true;document.getElementById('editor-view').hidden=false;QI.renderStudioOptions();if(QI.state.previewOpen)QI.renderPreview();};
  QI.saveStudio=function(){
    var studio=QI.captureStudioForm();if(!studio)return;QI.state.activeStudioId=studio.id;QI.persistState({manual:true});QI.renderStudioOptions();QI.renderSidebar();if(QI.state.previewOpen)QI.renderPreview();QI.showToast('工作室资料已保存并设为默认');
  };
  QI.newStudio=function(){
    QI.showPrompt('新建工作室资料','为这套资料起一个容易识别的名称。','例如：Mog Design 北京',function(name){
      QI.captureStudioForm();var base=QI.getStudio(QI.state.activeStudioId)||{},studio={id:QI.uid('s'),label:name,name:name,email:'',phone:'',web:'',addr:'',notes:base.notes||''};QI.state.studios.push(studio);QI.state.settingsStudioId=studio.id;QI.fillStudioForm(studio.id);QI.scheduleAutosave();
    });
  };
  QI.duplicateStudio=function(){
    QI.captureStudioForm();var source=QI.getStudio(QI.state.settingsStudioId);if(!source)return;var copy=QI.clone(source);copy.id=QI.uid('s');copy.label=(copy.label||copy.name||'工作室')+' 副本';QI.state.studios.push(copy);QI.state.settingsStudioId=copy.id;QI.fillStudioForm(copy.id);QI.scheduleAutosave();
  };
  QI.deleteStudio=function(){
    var state=QI.state;if(state.studios.length===1){QI.showAlert('无法删除','至少需要保留一套工作室资料。');return;}
    var studio=QI.getStudio(state.settingsStudioId);QI.showConfirm('删除工作室资料','确定删除“'+(studio?studio.label:'这套资料')+'”？引用它的报价单会改用默认资料。',function(){
      state.studios=state.studios.filter(function(item){return item.id!==state.settingsStudioId;});if(state.activeStudioId===state.settingsStudioId)state.activeStudioId=state.studios[0].id;
      state.quotes.forEach(function(q){if(q.studioProfileId===state.settingsStudioId)q.studioProfileId=state.activeStudioId;});state.settingsStudioId=state.activeStudioId;QI.fillStudioForm(state.settingsStudioId);QI.scheduleAutosave();
    });
  };
})();
