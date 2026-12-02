(function(){
  'use strict';

  var QI=window.QI;
  function themeFor(q){return QI.PAGE_THEMES[q&&q.pageTheme]||QI.PAGE_THEMES.classic;}
  function presetFor(q){return QI.DOCUMENT_PRESETS[q&&q.layoutPreset]||QI.DOCUMENT_PRESETS.classic;}
  function themeStyle(theme){return '--pv-accent:'+theme.accent+';--pv-heading:'+theme.heading+';--pv-text:'+theme.text+';--pv-muted:'+theme.muted+';--pv-soft:'+theme.soft+';--pv-group:'+theme.group+';--pv-border:'+theme.border;}

  QI.renderPreviewToolbar=function(){
    var toolbar=document.getElementById('preview-toolbar'),q=QI.getCurrentQuote();toolbar.innerHTML='';
    ['portrait','landscape'].forEach(function(value){var button=document.createElement('button');button.type='button';button.className='btn btn-sm '+(QI.state.orientation===value?'btn-primary':'btn-ghost');button.textContent=value==='portrait'?'纵向':'横向';button.addEventListener('click',function(){QI.state.orientation=value;QI.renderPreviewToolbar();QI.renderPreview();QI.scheduleAutosave();});toolbar.appendChild(button);});
    var presetLabel=document.createElement('span');presetLabel.className='preview-tool-label';presetLabel.textContent='版式';toolbar.appendChild(presetLabel);
    var preset=document.createElement('select');preset.className='toolbar-select';preset.setAttribute('aria-label','报价单版式');Object.keys(QI.DOCUMENT_PRESETS).forEach(function(key){var option=document.createElement('option');option.value=key;option.textContent=QI.DOCUMENT_PRESETS[key].label;preset.appendChild(option);});preset.value=q&&q.layoutPreset||'classic';preset.addEventListener('change',function(){var current=QI.getCurrentQuote();if(!current)return;current.layoutPreset=preset.value;QI.scheduleAutosave();QI.renderPreview();});toolbar.appendChild(preset);
    var themeLabel=document.createElement('span');themeLabel.className='preview-tool-label';themeLabel.textContent='配色';toolbar.appendChild(themeLabel);
    Object.keys(QI.PAGE_THEMES).forEach(function(key){var theme=QI.PAGE_THEMES[key],button=document.createElement('button');button.type='button';button.className='page-theme-chip'+(((q&&q.pageTheme)||'classic')===key?' active':'');button.title=theme.label;button.setAttribute('aria-label',theme.label+'配色');button.innerHTML='<span class="page-theme-swatches"><span class="page-theme-swatch" style="background:'+theme.accent+'"></span><span class="page-theme-swatch" style="background:'+theme.group+'"></span><span class="page-theme-swatch" style="background:'+theme.heading+'"></span></span><span>'+theme.label+'</span>';button.addEventListener('click',function(){var current=QI.getCurrentQuote();if(!current)return;current.pageTheme=key;QI.scheduleAutosave();QI.renderPreviewToolbar();QI.renderPreview();});toolbar.appendChild(button);});
    if(q&&q.sealImg&&!QI.state.sharedMode){
      var sealSize=document.createElement('select');sealSize.className='toolbar-select';sealSize.setAttribute('aria-label','签章大小');[{value:90,label:'小签章'},{value:120,label:'中签章'},{value:160,label:'大签章'}].forEach(function(item){var option=document.createElement('option');option.value=item.value;option.textContent=item.label;sealSize.appendChild(option);});sealSize.value=String(q.sealSize||120);sealSize.addEventListener('change',function(){QI.setSealSize(sealSize.value);});toolbar.appendChild(sealSize);
      var remove=document.createElement('button');remove.type='button';remove.className='btn btn-sm btn-ghost';remove.innerHTML='<i data-lucide="stamp"></i> 移除';remove.addEventListener('click',QI.removeSeal);toolbar.appendChild(remove);
    }
    var count=document.createElement('span');count.className='preview-page-count';count.id='preview-page-count';count.textContent=(document.getElementById('preview-content').dataset.pages||'-')+' 页';toolbar.appendChild(count);
    if(!QI.state.sharedMode){var close=document.createElement('button');close.type='button';close.className='btn btn-sm btn-ghost preview-close-mobile';close.innerHTML='<i data-lucide="x"></i> 关闭';close.addEventListener('click',QI.togglePreview);toolbar.appendChild(close);}QI.refreshIcons();
  };

  QI.togglePreview=function(){
    QI.state.previewOpen=!QI.state.previewOpen;var panel=document.getElementById('preview-panel'),resize=document.getElementById('preview-resize'),button=document.getElementById('btn-preview');
    panel.classList.toggle('open',QI.state.previewOpen);resize.style.display=QI.state.previewOpen?'block':'none';if(button)button.innerHTML=QI.state.previewOpen?'<i data-lucide="panel-right-close"></i> 关闭预览':'<i data-lucide="file-search"></i> 预览';
    if(QI.state.previewOpen){QI.renderPreviewToolbar();QI.renderPreview();}QI.refreshIcons();
  };

  function pageOpen(number,q,theme,orientation){return '<section class="pv-page '+orientation+' '+presetFor(q).className+'" data-page="'+number+'" style="'+themeStyle(theme)+'"><div class="pv-document">';}
  function pageClose(){return '</div>'+footer()+'</section>';}
  function footer(){return '<div class="pv-footer"><span class="pv-footer-mark">QI</span><span>Made by <a href="https://quoteit.cc">quoteit.cc</a></span></div>';}
  function header(q,studio){
    var html='<div class="pv-header"><div class="pv-brand-block"><div class="pv-brand">'+QI.esc(studio.name||'Mog Design')+'</div>';
    if(studio.web)html+='<div class="pv-brand-sub">'+QI.esc(studio.web)+'</div>';
    if(studio.email||studio.phone)html+='<div class="pv-brand-sub pv-contact-line">'+(studio.email?'<span>'+QI.esc(studio.email)+'</span>':'')+(studio.phone?'<span>'+QI.esc(studio.phone)+'</span>':'')+'</div>';
    html+='</div><div class="pv-meta"><div><strong>'+QI.esc(q.title||'报价单')+'</strong></div><div>编号：'+QI.esc(q.number||'-')+'</div><div>日期：'+QI.esc(q.date||'-')+'</div>';
    if(!q.hidePrices)html+='<div>有效期：'+QI.esc(q.expiry||'-')+'</div>';
    html+='</div></div>';
    return html;
  }
  function intro(q,studio){
    var html='';if(q.client||q.contact){html+='<div class="pv-section"><div class="pv-section-title">客户信息</div>';if(q.client)html+='<div>'+QI.esc(q.client)+'</div>';if(q.contact)html+='<div style="color:var(--pv-muted)">'+QI.esc(q.contact)+'</div>';html+='</div>';}
    if(q.desc)html+='<div class="pv-section"><div class="pv-section-title">项目描述</div><div class="pv-description pv-flow-text">'+QI.esc(q.desc)+'</div></div>';
    if(studio.addr)html+='<div class="pv-section pv-studio-address"><div class="pv-section-title">工作室地址</div><div style="color:var(--pv-muted)">'+QI.esc(studio.addr)+'</div></div>';
    return html;
  }
  function quoteColumns(q){
    var vis=QI.state.colVis,columns=[{label:'项目',weight:2,value:function(item){return item.name||'-';}}];
    if(q.items.some(function(item){return item.type!=='group'&&QI.isThumbnail(item.thumbnail);}))columns.push({label:'缩略图',weight:1.5,thumbnail:true});
    if(vis.cat)columns.push({label:'类别',weight:1,value:function(item){return item.cat||'';}});
    if(vis.qty)columns.push({label:'数量',quantity:true,weight:.65,right:true,value:function(item){return parseFloat(item.qty)||0;}});
    if(q.hidePrices){
      if(vis.start&&(q.items||[]).some(function(item){return item.start;}))columns.push({label:'开始',weight:1,value:function(item){return item.start||'';}});
      if(vis.end&&(q.items||[]).some(function(item){return item.end;}))columns.push({label:'结束',weight:1,value:function(item){return item.end||'';}});
    }else{
      var currency=q.currency||'¥';
      if(vis.price)columns.push({label:'单价',weight:1,right:true,value:function(item){return currency+QI.money(item.price);}});
      if(q.showSubtotal!==false)columns.push({label:'小计',weight:1,right:true,value:function(item){return currency+QI.money((parseFloat(item.qty)||0)*(parseFloat(item.price)||0));}});
    }
    return columns;
  }
  function quoteRow(columns,item){
    if(item&&item.type==='group')return '<div class="pv-grid-row pv-grid-group"><div>'+QI.esc(item.name||'分组')+'</div></div>';
    var total=columns.reduce(function(sum,column){return sum+column.weight;},0);
    var isQuantityTotal=item&&item.type==='quantity-total';
    var hasThumbnail=item&&!isQuantityTotal&&QI.isThumbnail(item.thumbnail);
    var rowClass=isQuantityTotal?' pv-grid-quantity-total':!item?' pv-grid-head':hasThumbnail?' pv-grid-with-thumbnail':'';
    return '<div class="pv-grid-row'+rowClass+'">'+columns.map(function(column,index){
      var value='',html,cellClass=column.right?'r':index===0&&item&&!isQuantityTotal?'pv-flow-text':'';
      if(isQuantityTotal)value=index===0?'数量总计':column.quantity?QI.formatQuantity(item.qty):'';
      else if(!item)value=column.label;
      else if(!column.thumbnail)value=column.value(item);
      if(column.thumbnail)cellClass='pv-thumb-cell';
      html=column.thumbnail&&hasThumbnail?'<div class="pv-thumb-frame"><img src="'+QI.esc(item.thumbnail)+'" alt="项目缩略图"></div>':QI.esc(value);
      return '<div class="'+cellClass+'" style="flex-basis:'+(column.weight/total*100)+'%">'+html+'</div>';
    }).join('')+'</div>';
  }

  QI.documentNotes=function(q,studio){
    if(q.hidePrices&&q.notes&&q.notes.replace(/\s/g,'')===String(studio.notes||'').replace(/\s/g,''))return '';
    return q.notes||'';
  };

  function totalsAndNotes(q,studio,totals){
    var html='';
    if(!q.hidePrices){
      var cur=QI.esc(q.currency||'¥');
      html='<div class="pv-section pv-totals">';
      if(q.showSubtotal!==false)html+='<div class="pv-total-row"><span class="lbl">小计</span><span>'+cur+QI.money(totals.subtotal)+'</span></div>';
      if(totals.discount)html+='<div class="pv-total-row"><span class="lbl">折扣 ('+q.discount+'%)</span><span>-'+cur+QI.money(totals.discount)+'</span></div>';
      if(totals.tax)html+='<div class="pv-total-row"><span class="lbl">税费 ('+q.tax+'%)</span><span>'+cur+QI.money(totals.tax)+'</span></div>';
      html+='<div class="pv-total-row grand"><span>合计</span><span>'+cur+QI.money(totals.total)+'</span></div></div>';
    }
    var notes=QI.documentNotes(q,studio);
    if(notes)html+='<div class="pv-section"><div class="pv-section-title">备注</div><div class="pv-notes pv-flow-text">'+QI.esc(notes)+'</div></div>';
    if(q.sealImg&&String(q.sealImg).indexOf('data:image/')===0){var size=Math.min(180,Math.max(70,parseInt(q.sealSize,10)||120));html+='<div class="pv-seal" style="height:'+(size+10)+'px"><img src="'+QI.esc(q.sealImg)+'" width="'+size+'" height="'+size+'" alt="工作室签章"></div>';}
    return html;
  }
  function buildGanttSVG(items,width,min,max,offset){
    var dayMs=86400000,days=(max-min)/dayMs+1,head=34,row=34,pad=176,height=head+items.length*row+10;
    var colors=QI.PALETTES[QI.state.palette].colors;
    function position(day){return pad+(day-min)/dayMs/days*(width-pad-24);}
    var svg='<svg class="pv-gantt-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="工作计划甘特图"><rect width="'+width+'" height="'+height+'" fill="#f7f7f5"/>';
    var date=new Date(min),lastX=-Infinity,endX=position(max);
    while(date.getTime()<=max){
      var x=position(date.getTime());
      if(x-lastX>=34&&(x===pad||endX-x>=34)){
        svg+=tick(date,x);lastX=x;
      }
      date.setUTCMonth(date.getUTCMonth()+1,1);
    }
    if(endX-lastX>=34)svg+=tick(new Date(max),endX);
    function tick(date,x){
      return '<text x="'+x+'" y="18" text-anchor="middle" fill="#666" font-size="10">'+(date.getUTCMonth()+1)+'/'+date.getUTCDate()+'</text><line x1="'+x+'" y1="'+head+'" x2="'+x+'" y2="'+height+'" stroke="#dedede"/>';
    }
    items.forEach(function(item,index){
      var y=head+index*row,start=Date.parse(item.start),end=Math.max(start,Date.parse(item.end))+dayMs;
      var name=Array.from(item.name||'-'),label=name.length>12?name.slice(0,11).join('')+'…':name.join('');
      svg+='<text x="8" y="'+(y+21)+'" fill="#222" font-size="12">'+QI.esc(label)+'</text><rect x="'+position(start)+'" y="'+(y+8)+'" width="'+Math.max(4,position(end)-position(start))+'" height="18" rx="4" fill="'+colors[(offset+index)%colors.length]+'" opacity=".88"/><line x1="0" y1="'+(y+row)+'" x2="'+width+'" y2="'+(y+row)+'" stroke="#dedede"/>';
    });
    return svg+'</svg>';
  }

  QI.buildDocument=async function(q,container,orientation){
    var studio=QI.getStudioForQuote(q),theme=themeFor(q),columns=quoteColumns(q),totals=QI.calcTotals(q);
    var wrapper=document.createElement('div'),source=document.createElement('div'),page,doc,grid,gridPages=0,contentHeight;
    wrapper.className='pv-pages';wrapper.style.zoom=1;
    container.replaceChildren(wrapper);

    function newPage(){
      wrapper.insertAdjacentHTML('beforeend',pageOpen(wrapper.childElementCount+1,q,theme,orientation)+pageClose());
      page=wrapper.lastElementChild;doc=page.firstElementChild;grid=null;
      contentHeight=page.querySelector('.pv-footer').offsetTop-doc.offsetTop-8;
    }
    function gridForPage(){
      if(!grid){
        var title=q.hidePrices?'工作记录':'报价明细';
        doc.insertAdjacentHTML('beforeend','<div class="pv-section pv-quote-page"><div class="pv-section-title">'+title+(gridPages?'（续）':'')+'</div><div class="pv-quote-grid">'+quoteRow(columns)+'</div></div>');
        grid=doc.lastElementChild.lastElementChild;gridPages++;
      }
      return grid;
    }
    function fits(){return doc.offsetHeight<=contentHeight;}
    function appendBlock(block,inGrid){
      var target=inGrid?gridForPage():doc;
      target.appendChild(block);
      if(fits())return;
      block.remove();
      if(inGrid&&target.childElementCount===1){
        target.parentElement.remove();grid=null;gridPages--;
      }
      if(doc.childElementCount)newPage();
      target=inGrid?gridForPage():doc;
      target.appendChild(block);
      if(fits())return;
      var field=block.querySelector('.pv-flow-text');
      if(!field)return;
      var text=Array.from(field.textContent);
      while(!fits()&&text.length>1){
        var low=1,high=text.length-1;
        while(low<high){
          var middle=Math.ceil((low+high)/2);
          field.textContent=text.slice(0,middle).join('');
          if(fits())low=middle;else high=middle-1;
        }
        field.textContent=text.splice(0,low).join('');
        var rest=block.cloneNode(true);
        if(rest.classList.contains('pv-entry')){
          rest.querySelector('.pv-grid-group')?.remove();
          rest.querySelectorAll('.pv-grid-row>div:not(.pv-flow-text)').forEach(function(cell){cell.textContent='';});
        }
        block=rest;field=block.querySelector('.pv-flow-text');field.textContent=text.join('');
        newPage();
        (inGrid?gridForPage():doc).appendChild(block);
      }
    }

    var items=q.items||[],entries='',group='';
    items.forEach(function(item){
      if(item.type==='group'){
        if(group)entries+='<div class="pv-entry">'+group+'</div>';
        group=quoteRow(columns,item);
        return;
      }
      entries+='<div class="pv-entry">'+group+quoteRow(columns,item)+'</div>';
      group='';
      if(item.note)entries+='<div class="pv-grid-row pv-grid-note"><div class="pv-flow-text">'+QI.esc(item.note)+'</div></div>';
    });
    if(group)entries+='<div class="pv-entry">'+group+'</div>';
    if(columns.some(function(column){return column.quantity;}))entries+=quoteRow(columns,{type:'quantity-total',qty:totals.quantity});
    newPage();
    // Load the document's actual font subsets before measuring wrapped text.
    source.innerHTML=header(q,studio)+intro(q,studio)+'<div class="pv-section pv-quote-page"><div class="pv-quote-grid">'+quoteRow(columns)+entries+'</div></div>'+totalsAndNotes(q,studio,totals);
    doc.appendChild(source);
    await document.fonts.ready;
    if(wrapper.parentNode!==container)return null;
    source.remove();
    Array.from(source.children).forEach(function(block){
      if(block.classList.contains('pv-quote-page')){
        gridForPage();
        Array.from(block.firstElementChild.children).slice(1).forEach(function(entry){appendBlock(entry,true);});
      }else appendBlock(block,false);
    });
    var ganttItems=items.filter(QI.validGanttItem);
    if(ganttItems.length){
      var dates=ganttItems.flatMap(function(item){return[Date.parse(item.start),Date.parse(item.end)];});
      var min=Math.min.apply(null,dates),max=Math.max.apply(null,dates);
      for(var index=0;index<ganttItems.length;){
        newPage();
        var width=doc.clientWidth;
        doc.innerHTML='<div class="pv-section pv-gantt-section"><div class="pv-section-title">工作计划甘特图'+(index?'（续）':'')+'</div></div>';
        var rows=Math.max(1,Math.floor((contentHeight-doc.offsetHeight-44)/34));
        doc.firstElementChild.insertAdjacentHTML('beforeend',buildGanttSVG(ganttItems.slice(index,index+rows),width,min,max,index));
        index+=rows;
      }
    }
    return wrapper;
  };

  QI.renderPreview=async function(){
    var q=QI.captureCurrentForm()||QI.getCurrentQuote(),container=document.getElementById('preview-content');
    if(!q){container.innerHTML='<p class="empty-state">请先创建一份报价单。</p>';delete container.dataset.pages;return;}
    var wrapper=await QI.buildDocument(q,container,QI.state.orientation);
    if(!wrapper)return;
    container.dataset.pages=String(wrapper.childElementCount);
    var count=document.getElementById('preview-page-count');
    if(count)count.textContent=wrapper.childElementCount+' 页';
    QI.applyPreviewZoom();
  };

  QI.applyPreviewZoom=function(){
    var pages=document.querySelector('#preview-content .pv-pages'),page=pages&&pages.querySelector('.pv-page'),panel=document.getElementById('preview-panel');if(!pages||!page||!panel)return;pages.style.zoom=1;var available=Math.max(260,panel.clientWidth-(window.innerWidth<=900?20:42)),scale=Math.min(window.innerWidth<=900?1:.78,available/page.offsetWidth);pages.style.zoom=Math.max(.28,scale).toFixed(3);
  };

  QI.initPreviewResize=function(){
    var handle=document.getElementById('preview-resize'),panel=document.getElementById('preview-panel'),dragging=false,startX=0,startWidth=0;handle.style.display='none';handle.addEventListener('mousedown',function(event){dragging=true;startX=event.clientX;startWidth=panel.offsetWidth;document.body.style.cursor='col-resize';document.body.style.userSelect='none';});document.addEventListener('mousemove',function(event){if(!dragging)return;var width=Math.max(460,Math.min(980,startWidth-(event.clientX-startX)));panel.style.width=width+'px';panel.style.minWidth=width+'px';QI.applyPreviewZoom();});document.addEventListener('mouseup',function(){if(!dragging)return;dragging=false;document.body.style.cursor='';document.body.style.userSelect='';});window.addEventListener('resize',QI.applyPreviewZoom);
  };
})();
