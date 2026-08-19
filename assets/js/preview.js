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

  function pageOpen(number,q,theme){return '<section class="pv-page '+QI.state.orientation+' '+presetFor(q).className+'" data-page="'+number+'" style="'+themeStyle(theme)+'"><div class="pv-document">';}
  function pageClose(){return '</div>'+footer()+'</section>';}
  function footer(){return '<div class="pv-footer"><span class="pv-footer-mark">QI</span><span>Made by <a href="https://quoteit.cc">quoteit.cc</a></span></div>';}
  function header(q,studio){
    var html='<div class="pv-header"><div class="pv-brand-block"><div class="pv-brand">'+QI.esc(studio.name||'Mog Design')+'</div>';
    if(studio.web)html+='<div class="pv-brand-sub">'+QI.esc(studio.web)+'</div>';
    if(studio.email||studio.phone)html+='<div class="pv-brand-sub pv-contact-line">'+(studio.email?'<span>'+QI.esc(studio.email)+'</span>':'')+(studio.phone?'<span>'+QI.esc(studio.phone)+'</span>':'')+'</div>';
    html+='</div><div class="pv-meta"><div><strong>'+QI.esc(q.title||'报价单')+'</strong></div><div>编号：'+QI.esc(q.number||'-')+'</div><div>日期：'+QI.esc(q.date||'-')+'</div><div>有效期：'+QI.esc(q.expiry||'-')+'</div></div></div>';
    return html;
  }
  function intro(q,studio){
    var html='';if(q.client||q.contact){html+='<div class="pv-section"><div class="pv-section-title">客户信息</div>';if(q.client)html+='<div>'+QI.esc(q.client)+'</div>';if(q.contact)html+='<div style="color:var(--pv-muted)">'+QI.esc(q.contact)+'</div>';html+='</div>';}
    if(q.desc)html+='<div class="pv-section"><div class="pv-section-title">项目描述</div><div class="pv-description">'+QI.esc(q.desc)+'</div></div>';
    if(studio.addr)html+='<div class="pv-section pv-studio-address"><div class="pv-section-title">工作室地址</div><div style="color:var(--pv-muted)">'+QI.esc(studio.addr)+'</div></div>';
    return html;
  }
  function gridWidths(){var vis=QI.state.colVis,weights=[2];if(vis.cat)weights.push(1);if(vis.qty)weights.push(.65);if(vis.price)weights.push(.9);weights.push(.9);var total=weights.reduce(function(sum,n){return sum+n;},0);return weights.map(function(n){return(n/total*100).toFixed(3)+'%';});}
  function quoteGrid(items,q,continued){
    var vis=QI.state.colVis,widths=gridWidths(),column=0,cur=QI.esc(q.currency||'¥'),html='<div class="pv-section pv-quote-page'+(continued?' continued':'')+'"><div class="pv-section-title">报价明细'+(continued?'（续）':'')+'</div><div class="pv-quote-grid"><div class="pv-grid-row pv-grid-head"><div style="width:'+widths[column++]+'">项目</div>';
    if(vis.cat)html+='<div style="width:'+widths[column++]+'">类别</div>';if(vis.qty)html+='<div class="r" style="width:'+widths[column++]+'">数量</div>';if(vis.price)html+='<div class="r" style="width:'+widths[column++]+'">单价</div>';html+='<div class="r" style="width:'+widths[column]+'">小计</div></div>';
    (items||[]).forEach(function(item){
      if(item.type==='group'){html+='<div class="pv-grid-row pv-grid-group"><div>'+QI.esc(item.name||'分组')+'</div></div>';return;}
      var subtotal=(parseFloat(item.qty)||0)*(parseFloat(item.price)||0);column=0;html+='<div class="pv-grid-row"><div style="width:'+widths[column++]+'">'+QI.esc(item.name||'-')+'</div>';
      if(vis.cat)html+='<div style="width:'+widths[column++]+'">'+QI.esc(item.cat||'')+'</div>';if(vis.qty)html+='<div class="r" style="width:'+widths[column++]+'">'+(parseFloat(item.qty)||0)+'</div>';if(vis.price)html+='<div class="r" style="width:'+widths[column++]+'">'+cur+QI.money(item.price)+'</div>';html+='<div class="r" style="width:'+widths[column]+'">'+cur+QI.money(subtotal)+'</div></div>';if(item.note)html+='<div class="pv-grid-row pv-grid-note"><div>'+QI.esc(item.note)+'</div></div>';
    });return html+'</div></div>';
  }
  function totalsAndNotes(q){
    var totals=QI.calcTotals(q),cur=QI.esc(q.currency||'¥'),html='<div class="pv-section pv-totals"><div class="pv-total-row"><span class="lbl">小计</span><span>'+cur+QI.money(totals.subtotal)+'</span></div>';if(totals.discount)html+='<div class="pv-total-row"><span class="lbl">折扣 ('+q.discount+'%)</span><span>-'+cur+QI.money(totals.discount)+'</span></div>';if(totals.tax)html+='<div class="pv-total-row"><span class="lbl">税费 ('+q.tax+'%)</span><span>'+cur+QI.money(totals.tax)+'</span></div>';html+='<div class="pv-total-row grand"><span>合计</span><span>'+cur+QI.money(totals.total)+'</span></div></div>';if(q.notes)html+='<div class="pv-section"><div class="pv-section-title">备注</div><div class="pv-notes">'+QI.esc(q.notes)+'</div></div>';if(q.sealImg&&String(q.sealImg).indexOf('data:image/')===0){var size=Math.min(180,Math.max(70,parseInt(q.sealSize,10)||120));html+='<div class="pv-seal" style="height:'+(size+10)+'px"><img src="'+QI.esc(q.sealImg)+'" width="'+size+'" height="'+size+'" alt="工作室签章"></div>';}return html;
  }
  function buildGanttSVG(items,width){
    var dates=[];items.forEach(function(item){dates.push(item.start,item.end);});dates.sort();var min=new Date(dates[0]+'T00:00:00'),max=new Date(dates[dates.length-1]+'T00:00:00'),days=Math.max(1,Math.ceil((max-min)/86400000)+1),head=34,row=34,pad=120,height=head+items.length*row+10,colors=QI.PALETTES[QI.state.palette].colors,svg='<svg class="pv-gantt-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="工作计划甘特图"><rect width="'+width+'" height="'+height+'" fill="#f7f7f5"/>';
    for(var day=0;day<=days;day++){var x=pad+day/days*(width-pad-20),date=new Date(min.getTime()+day*86400000);if(day===0||date.getDate()===1||day===days){svg+='<text x="'+(x-10).toFixed(2)+'" y="18" fill="#666" font-size="10" font-family="Outfit, Noto Sans SC, sans-serif">'+(date.getMonth()+1)+'/'+date.getDate()+'</text><line x1="'+x.toFixed(2)+'" y1="'+head+'" x2="'+x.toFixed(2)+'" y2="'+height+'" stroke="#dedede"/>';}}
    items.forEach(function(item,index){var y=head+index*row,start=(new Date(item.start+'T00:00:00')-min)/86400000,end=Math.max(start,(new Date(item.end+'T00:00:00')-min)/86400000)+1,x1=pad+start/days*(width-pad-20),x2=pad+end/days*(width-pad-20);svg+='<text x="8" y="'+(y+row/2+4)+'" fill="#222" font-size="12" font-family="Outfit, Noto Sans SC, sans-serif">'+QI.esc((item.name||'-').slice(0,18))+'</text><rect x="'+x1.toFixed(2)+'" y="'+(y+8)+'" width="'+Math.max(4,x2-x1).toFixed(2)+'" height="18" rx="4" fill="'+colors[index%colors.length]+'" opacity=".88"/><line x1="0" y1="'+(y+row)+'" x2="'+width+'" y2="'+(y+row)+'" stroke="#dedede"/>';});return svg+'</svg>';
  }
  function ganttPage(q,number,theme){var items=(q.items||[]).filter(QI.validGanttItem);if(!items.length)return'';return pageOpen(number,q,theme)+'<div class="pv-section pv-gantt-section"><div class="pv-section-title">工作计划甘特图</div>'+buildGanttSVG(items,QI.state.orientation==='landscape'?1000:680)+'</div>'+pageClose();}

  function splitItems(q){
    var portrait=QI.state.orientation==='portrait',preset=q.layoutPreset||'classic',base=portrait?{classic:20,editorial:17,studio:21,compact:30}[preset]:{classic:11,editorial:9,studio:12,compact:17}[preset],introPenalty=(q.client||q.contact?2:0)+(q.desc?Math.min(6,Math.ceil(q.desc.length/70)+1):0),tailPenalty=4+(q.notes?Math.min(7,Math.ceil(q.notes.length/65)+1):0),limit=Math.max(5,base-introPenalty),chunks=[],chunk=[],units=0;
    (q.items||[]).forEach(function(item){var itemUnits=1+(item.type!=='group'&&item.note?1:0);if(chunk.length&&units+itemUnits>limit){if(chunk[chunk.length-1].type==='group'){var carry=chunk.pop();chunks.push(chunk);chunk=[carry];units=1;}else{chunks.push(chunk);chunk=[];units=0;}limit=base;}chunk.push(item);units+=itemUnits;});if(chunk.length||!chunks.length)chunks.push(chunk);
    if(chunks.length&&chunks[chunks.length-1].length>Math.max(3,base-tailPenalty)){var last=chunks.pop(),cut=Math.max(1,last.length-tailPenalty);chunks.push(last.slice(0,cut),last.slice(cut));}
    return chunks.filter(function(part){return part.length;});
  }
  function fullQuoteHTML(q,studio,theme){return '<div class="pv-pages">'+pageOpen(1,q,theme)+header(q,studio)+intro(q,studio)+quoteGrid(q.items,q,false)+totalsAndNotes(q)+pageClose()+ganttPage(q,2,theme)+'</div>';}
  function paginatedQuoteHTML(q,studio,theme){var chunks=splitItems(q),html='<div class="pv-pages">',number=0;chunks.forEach(function(items,index){number++;html+=pageOpen(number,q,theme)+(index===0?header(q,studio)+intro(q,studio):'')+quoteGrid(items,q,index>0)+(index===chunks.length-1?totalsAndNotes(q):'')+pageClose();});var gantt=ganttPage(q,number+1,theme);return html+gantt+'</div>';}

  function nextFrame(){return new Promise(function(resolve){requestAnimationFrame(function(){requestAnimationFrame(resolve);});});}
  function pageFit(page){var doc=page&&page.querySelector('.pv-document');if(!page||!doc)return{fits:true,ratio:1};var style=getComputedStyle(page),available=page.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-28,required=doc.scrollHeight;return{fits:required<=available,ratio:available/Math.max(required,1),available:available,required:required};}
  function fitNearOverflowPages(){document.querySelectorAll('#preview-content .pv-page').forEach(function(page){var fit=pageFit(page);if(!fit.fits&&fit.ratio>=QI.CONFIG.fitThreshold){page.classList.add('fit-one');page.style.setProperty('--pv-fit-scale',Math.max(QI.CONFIG.fitThreshold,fit.ratio-.005).toFixed(4));page.dataset.fit='true';}});}

  QI.renderPreview=async function(){
    var q=QI.captureCurrentForm()||QI.getCurrentQuote(),container=document.getElementById('preview-content');if(!q){container.innerHTML='<p class="empty-state">请先创建一份报价单。</p>';return;}
    var studio=QI.getStudioForQuote(q),theme=themeFor(q);container.innerHTML=fullQuoteHTML(q,studio,theme);await document.fonts.ready;await nextFrame();var first=container.querySelector('.pv-page'),fit=pageFit(first);
    if(!fit.fits&&fit.ratio>=QI.CONFIG.fitThreshold){first.classList.add('fit-one');first.style.setProperty('--pv-fit-scale',Math.max(QI.CONFIG.fitThreshold,fit.ratio-.005).toFixed(4));first.dataset.fit='true';}
    else if(!fit.fits){container.innerHTML=paginatedQuoteHTML(q,studio,theme);await nextFrame();fitNearOverflowPages();}
    var pages=container.querySelectorAll('.pv-page');container.dataset.pages=String(pages.length);var count=document.getElementById('preview-page-count');if(count)count.textContent=pages.length+' 页';QI.applyPreviewZoom();
  };

  QI.applyPreviewZoom=function(){
    var pages=document.querySelector('#preview-content .pv-pages'),page=pages&&pages.querySelector('.pv-page'),panel=document.getElementById('preview-panel');if(!pages||!page||!panel)return;pages.style.zoom=1;var available=Math.max(260,panel.clientWidth-(window.innerWidth<=900?20:42)),scale=Math.min(window.innerWidth<=900?1:.78,available/page.offsetWidth);pages.style.zoom=Math.max(.28,scale).toFixed(3);
  };

  QI.initPreviewResize=function(){
    var handle=document.getElementById('preview-resize'),panel=document.getElementById('preview-panel'),dragging=false,startX=0,startWidth=0;handle.style.display='none';handle.addEventListener('mousedown',function(event){dragging=true;startX=event.clientX;startWidth=panel.offsetWidth;document.body.style.cursor='col-resize';document.body.style.userSelect='none';});document.addEventListener('mousemove',function(event){if(!dragging)return;var width=Math.max(460,Math.min(980,startWidth-(event.clientX-startX)));panel.style.width=width+'px';panel.style.minWidth=width+'px';QI.applyPreviewZoom();});document.addEventListener('mouseup',function(){if(!dragging)return;dragging=false;document.body.style.cursor='';document.body.style.userSelect='';});window.addEventListener('resize',QI.applyPreviewZoom);
  };
})();
