(function(){
  'use strict';

  var QI=window.QI;
  function money(value){return Number(value||0).toLocaleString('zh-CN',{maximumFractionDigits:2});}
  function addDays(date,days){var copy=new Date(date.getFullYear(),date.getMonth(),date.getDate()+days);return QI.localDate(copy);}

  QI.makeQuote=function(){
    var state=QI.state,now=new Date(),year=now.getFullYear(),max=0;
    state.quotes.forEach(function(q){var match=String(q.number||'').match(new RegExp('^QT-'+year+'-(\\d+)$'));if(match)max=Math.max(max,parseInt(match[1],10)||0);});
    var studio=QI.getStudio(state.activeStudioId);
    return{id:QI.uid('q'),title:'新建报价单',number:'QT-'+year+'-'+String(max+1).padStart(3,'0'),client:'',contact:'',date:QI.localDate(now),expiry:addDays(now,30),desc:'',tax:3,discount:0,currency:'¥',notes:studio&&studio.notes||'',items:[],folder:null,pageTheme:'classic',layoutPreset:'classic',studioProfileId:state.activeStudioId};
  };
  QI.newQuote=function(){
    QI.flushAutosave();var quote=QI.makeQuote();QI.state.quotes.push(quote);QI.state.currentId=quote.id;QI.fillForm(quote);QI.renderWorkspace();QI.persistState();QI.closeSidebar();
  };
  QI.deleteQuote=function(id){
    var quote=QI.state.quotes.find(function(q){return q.id===id;});
    QI.showConfirm('删除报价单','确定删除“'+(quote?quote.title:'这份报价')+'”？此操作无法撤销。',function(){
      var state=QI.state;state.quotes=state.quotes.filter(function(q){return q.id!==id;});
      if(state.currentId===id){state.currentId=state.quotes.length?state.quotes[0].id:null;if(state.currentId)QI.fillForm(QI.getCurrentQuote());else QI.clearForm();}
      QI.renderWorkspace();QI.persistState({manual:true});
    });
  };
  QI.newFolder=function(){QI.showPrompt('新建文件夹','请输入文件夹名称。','文件夹名称',function(name){QI.state.folders.push({id:QI.uid('f'),name:name});QI.renderSidebar();QI.scheduleAutosave();});};
  QI.deleteFolder=function(id){QI.showConfirm('删除文件夹','文件夹中的报价单会移到未分组区域。',function(){QI.state.folders=QI.state.folders.filter(function(folder){return folder.id!==id;});QI.state.quotes.forEach(function(q){if(q.folder===id)q.folder=null;});QI.renderSidebar();QI.scheduleAutosave();});};

  QI.loadQuote=function(id){
    if(QI.state.currentId===id){QI.closeSidebar();return;}
    QI.flushAutosave();var quote=QI.state.quotes.find(function(q){return q.id===id;});if(!quote)return;
    QI.state.currentId=id;QI.fillForm(quote);QI.renderWorkspace(true);QI.showEditor();
  };
  QI.fillForm=function(q){
    ['title','number','client','contact','date','expiry','desc','notes'].forEach(function(key){var el=document.getElementById('f-'+key);if(el)el.value=q[key]||'';});
    document.getElementById('f-tax').value=q.tax==null?3:q.tax;document.getElementById('f-discount').value=q.discount||0;document.getElementById('f-currency').value=q.currency||'¥';
    document.getElementById('quote-title-display').textContent=q.title||'未命名报价';document.getElementById('mobile-title').textContent=q.title||'未命名报价';QI.renderStudioOptions();document.getElementById('f-studio').value=q.studioProfileId||QI.state.activeStudioId;
    document.getElementById('share-bar').hidden=true;
    QI.renderPricing();
  };
  QI.captureCurrentForm=function(){
    var q=QI.getCurrentQuote();if(!q||QI.state.sharedMode)return q;
    ['title','number','client','contact','date','expiry','desc','notes'].forEach(function(key){var el=document.getElementById('f-'+key);if(el)q[key]=el.value;});
    q.title=q.title.trim()||'未命名报价';q.tax=parseFloat(document.getElementById('f-tax').value)||0;q.discount=Math.min(100,Math.max(0,parseFloat(document.getElementById('f-discount').value)||0));q.currency=document.getElementById('f-currency').value||'¥';q.studioProfileId=document.getElementById('f-studio').value||QI.state.activeStudioId;delete q.studioSnapshot;return q;
  };
  QI.clearForm=function(){
    ['title','number','client','contact','date','expiry','desc','notes'].forEach(function(key){var el=document.getElementById('f-'+key);if(el)el.value='';});
    document.getElementById('items-body').innerHTML='';document.getElementById('summary').innerHTML='';document.getElementById('quote-title-display').textContent='暂无报价单';document.getElementById('mobile-title').textContent='Quote It';
    QI.renderPricing();
  };
  QI.saveQuote=function(){QI.flushAutosave({manual:true});QI.renderSidebar();QI.showToast('报价单已保存');};
  QI.renderWorkspace=function(keepSidebarRows){if(keepSidebarRows)QI.updateSidebarQuotes();else QI.renderSidebar();QI.renderStudioOptions();QI.renderItems();QI.renderSummary();QI.renderGantt();if(QI.state.previewOpen){QI.renderPreviewToolbar();QI.renderPreview();}QI.refreshIcons();};

  QI.renderPricing=function(){
    var q=QI.getCurrentQuote(),toggle=document.getElementById('f-hide-prices');
    toggle.checked=!!(q&&q.hidePrices);
    toggle.disabled=!q;
    document.getElementById('btn-clear-prices').disabled=!q;
    document.getElementById('share-bar').hidden=true;
  };
  QI.clearPrices=function(){
    var q=QI.getCurrentQuote();if(!q)return;
    QI.showConfirm('清除金额','清除当前文件的单价、折扣和税率，并隐藏金额。项目、数量、日期和备注会保留。',function(){
      q.items.forEach(function(item){if(item.type!=='group')item.price=0;});
      q.tax=0;q.discount=0;q.hidePrices=true;
      document.getElementById('f-tax').value=0;
      document.getElementById('f-discount').value=0;
      QI.renderPricing();QI.renderItems();QI.renderSummary();
      QI.flushAutosave({manual:true});
      if(QI.state.previewOpen)QI.renderPreview();
    });
  };

  QI.addItem=function(){var q=QI.getCurrentQuote();if(!q)return;q.items.push({type:'item',name:'',cat:QI.CATS[0],qty:1,price:0,start:'',end:'',note:''});QI.renderItems();QI.renderSummary();QI.renderGantt();if(QI.state.previewOpen)QI.renderPreview();QI.scheduleAutosave();};
  QI.addGroup=function(){var q=QI.getCurrentQuote();if(!q)return;q.items.push({type:'group',name:'分组标题'});QI.renderItems();QI.scheduleAutosave();};
  QI.groupByCategory=function(){
    var q=QI.getCurrentQuote();if(!q||!q.items.some(function(item){return item.type!=='group';}))return;
    QI.showConfirm('按类别分组','用类别替换当前文件的分组标题，同类项目保持原有顺序。',function(){
      var previous=q.items,groups=new Map();
      previous.forEach(function(item){
        if(item.type==='group')return;
        var cat=item.cat||'其他';
        if(!groups.has(cat))groups.set(cat,[]);
        groups.get(cat).push(item);
      });
      var categories=QI.CATS.concat(Array.from(groups.keys()).filter(function(cat){return !QI.CATS.includes(cat);}));
      q.items=categories.filter(function(cat){return groups.has(cat);}).flatMap(function(cat){return [{type:'group',name:cat}].concat(groups.get(cat));});
      if(!QI.flushAutosave({manual:true})){q.items=previous;return;}
      QI.renderWorkspace(true);
    });
  };

  function setThumbnail(q,item,value){
    if(QI.getCurrentQuote()!==q||!q.items.includes(item))return;
    var previous=item.thumbnail;
    if(value)item.thumbnail=value;else delete item.thumbnail;
    if(!QI.flushAutosave()){
      if(previous)item.thumbnail=previous;else delete item.thumbnail;
      QI.showAlert('无法保存缩略图','浏览器存储空间不足，原有内容未更改。');
      return;
    }
    QI.renderItems();
    if(QI.state.previewOpen)QI.renderPreview();
  }

  function pickThumbnail(q,item){
    var input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
    input.addEventListener('change',async function(){
      var file=input.files[0];if(!file)return;
      if(file.size>12*1024*1024){QI.showAlert('图片过大','请选择不超过 12 MB 的图片。');return;}
      var url=URL.createObjectURL(file),value;
      try{
        var image=new Image();image.src=url;await image.decode();
        var canvas=document.createElement('canvas'),ratio=Math.min(1,320/Math.max(image.naturalWidth,image.naturalHeight));
        canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
        var ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
        value=canvas.toDataURL('image/jpeg',.72);
        if(!QI.isThumbnail(value))throw new Error('Invalid thumbnail');
      }catch(error){QI.showAlert('无法读取图片','请选择有效的 JPG、PNG 或 WebP 图片。');return;}
      finally{URL.revokeObjectURL(url);}
      setThumbnail(q,item,value);
    },{once:true});
    input.click();
  }
  QI.removeItem=function(index){var q=QI.getCurrentQuote();if(!q)return;q.items.splice(index,1);QI.renderItems();QI.renderSummary();QI.renderGantt();if(QI.state.previewOpen)QI.renderPreview();QI.scheduleAutosave();};
  QI.updateItem=function(index,key,value){
    var q=QI.getCurrentQuote(),item=q&&q.items[index];if(!item)return;if(key==='qty'||key==='price')value=Math.max(0,parseFloat(value)||0);item[key]=value;
    if(key==='qty'||key==='price'){var totalCell=document.querySelector('#items-body tr[data-idx="'+index+'"] .td-total');if(totalCell)totalCell.textContent=(q.currency||'¥')+money((parseFloat(item.qty)||0)*(parseFloat(item.price)||0));QI.renderSummary();}if(key==='start'||key==='end')QI.renderGantt();if(QI.state.previewOpen)QI.renderPreview();QI.scheduleAutosave();
  };

  QI.renderColumnChips=function(){
    var container=document.getElementById('col-chips'),q=QI.getCurrentQuote(),vis=QI.state.colVis;
    container.innerHTML='<span class="col-chip-label">显示列：</span>';
    var columns=[...QI.COLUMNS.slice(0,3),{key:'subtotal',label:'小计'},...QI.COLUMNS.slice(3)];
    columns.forEach(function(col,index){
      var isSubtotal=col.key==='subtotal';
      var enabled=isSubtotal?!!q&&q.showSubtotal!==false:!!vis[col.key];
      var button=document.createElement('button');
      button.type='button';
      button.className='col-chip'+(enabled?' active':'');
      button.textContent=col.label;
      button.setAttribute('aria-pressed',String(enabled));
      button.disabled=isSubtotal&&!q;
      button.addEventListener('click',function(){
        if(isSubtotal){
          q.showSubtotal=!enabled;
          document.getElementById('share-bar').hidden=true;
        }else vis[col.key]=!enabled;
        QI.renderItems();
        container.children[index+1].focus();
        if(isSubtotal)QI.renderSummary();
        if(QI.state.previewOpen)QI.renderPreview();
        QI.scheduleAutosave();
      });
      container.appendChild(button);
    });
  };

  QI.renderItems=function(){
    QI.renderColumnChips();var q=QI.getCurrentQuote(),vis=QI.state.colVis,head=document.getElementById('items-thead'),body=document.getElementById('items-body');
    var showSubtotal=!!q&&q.showSubtotal!==false,footer=document.getElementById('items-total');
    var row='<tr><th style="width:28px"></th><th>项目名称</th>';
    if(vis.cat)row+='<th style="width:12%">类别</th>';
    if(vis.qty)row+='<th class="r" style="width:7%">数量</th>';
    if(vis.price)row+='<th class="r" style="width:11%">单价</th>';
    if(showSubtotal)row+='<th class="r" style="width:11%">小计</th>';
    if(vis.start)row+='<th style="width:12%">开始</th>';
    if(vis.end)row+='<th style="width:12%">结束</th>';
    head.innerHTML=row+'<th style="width:64px"></th></tr>';
    body.innerHTML='';footer.innerHTML='';
    body.classList.toggle('has-item-thumbnails',!!q&&q.items.some(function(item){return item.type!=='group'&&QI.isThumbnail(item.thumbnail);}));
    document.getElementById('btn-group-category').disabled=!q||!q.items.some(function(item){return item.type!=='group';});
    if(!q)return;
    var columnCount=head.rows[0].cells.length;
    if(vis.qty){
      var beforeQuantity=vis.cat?3:2;
      var afterQuantity=columnCount-beforeQuantity-1;
      footer.innerHTML='<tr><th scope="row" colspan="'+beforeQuantity+'">数量总计</th><td id="items-quantity-total" class="td-total">'+QI.formatQuantity(QI.calcTotals(q).quantity)+'</td><td colspan="'+afterQuantity+'"></td></tr>';
    }
    q.items.forEach(function(item,index){
      var tr=document.createElement('tr');tr.dataset.idx=index;
      if(item.type==='group'){
        tr.className='group-row';var span=columnCount-2;
        tr.innerHTML='<td><span class="drag-handle" draggable="true" data-idx="'+index+'" aria-label="拖动分组">⠿</span></td><td colspan="'+span+'"><input data-field="name" value="'+QI.esc(item.name)+'" aria-label="分组名称"></td><td><button class="item-del-btn" type="button" aria-label="删除分组"><i data-lucide="x"></i></button></td>';
      }else{
        var categories=item.cat&&!QI.CATS.includes(item.cat)?QI.CATS.concat(item.cat):QI.CATS;
        var subtotal=(parseFloat(item.qty)||0)*(parseFloat(item.price)||0),catOptions=categories.map(function(cat){return '<option'+(cat===item.cat?' selected':'')+'>'+QI.esc(cat)+'</option>';}).join('');
        var hasThumb=QI.isThumbnail(item.thumbnail),thumbLabel=hasThumb?'替换缩略图':'上传缩略图';
        var thumb=hasThumb?'<img src="'+QI.esc(item.thumbnail)+'" alt="">':'<i data-lucide="image-plus"></i>';
        var html='<td><span class="drag-handle" draggable="true" data-idx="'+index+'" aria-label="拖动条目">⠿</span></td><td><div class="item-name-cell"><input data-field="name" value="'+QI.esc(item.name)+'" placeholder="项目名称"><div class="item-thumb-tools"><button class="item-note-btn item-thumb-btn'+(hasThumb?' has-image':'')+'" type="button" title="'+thumbLabel+'" aria-label="'+thumbLabel+'">'+thumb+'</button>';
        if(hasThumb)html+='<button class="item-del-btn item-thumb-remove" type="button" title="移除缩略图" aria-label="移除缩略图"><i data-lucide="x"></i></button>';
        html+='</div></div></td>';
        if(vis.cat)html+='<td><select data-field="cat">'+catOptions+'</select></td>';if(vis.qty)html+='<td><input data-field="qty" type="number" value="'+(item.qty==null?1:item.qty)+'" min="0" inputmode="decimal" style="text-align:right"></td>';if(vis.price)html+='<td><input data-field="price" type="number" value="'+(item.price||0)+'" min="0" inputmode="decimal" style="text-align:right"></td>';
        if(showSubtotal)html+='<td class="td-total">'+QI.esc(q.currency||'¥')+money(subtotal)+'</td>';
        if(vis.start)html+='<td><input data-field="start" type="date" value="'+QI.esc(item.start||'')+'"></td>';if(vis.end)html+='<td><input data-field="end" type="date" value="'+QI.esc(item.end||'')+'"></td>';
        html+='<td><button class="item-note-btn" type="button" aria-label="编辑备注"><i data-lucide="pencil-line"></i></button><button class="item-del-btn" type="button" aria-label="删除条目"><i data-lucide="x"></i></button></td>';tr.innerHTML=html;
      }
      tr.querySelectorAll('[data-field]').forEach(function(field){field.addEventListener('input',function(){QI.updateItem(index,field.dataset.field,field.value);});});
      var del=tr.querySelector('.item-del-btn:not(.item-thumb-remove)');if(del)del.addEventListener('click',function(){QI.removeItem(index);});
      var thumbButton=tr.querySelector('.item-thumb-btn');if(thumbButton)thumbButton.addEventListener('click',function(){pickThumbnail(q,item);});
      var removeThumb=tr.querySelector('.item-thumb-remove');if(removeThumb)removeThumb.addEventListener('click',function(){setThumbnail(q,item,'');});
      var note=tr.querySelector('.item-note-btn');if(note)note.addEventListener('click',function(){var noteRow=document.getElementById('note-row-'+index);if(noteRow)noteRow.hidden=!noteRow.hidden;});
      body.appendChild(tr);
      if(item.type!=='group'){
        var noteRow=document.createElement('tr');noteRow.id='note-row-'+index;noteRow.hidden=!item.note;noteRow.innerHTML='<td colspan="99" style="padding:0 8px 7px 32px"><input class="note-input" placeholder="备注说明" value="'+QI.esc(item.note||'')+'" aria-label="条目备注"></td>';
        noteRow.querySelector('input').addEventListener('input',function(event){QI.updateItem(index,'note',event.target.value);});body.appendChild(noteRow);
      }
    });
    bindRowDrag(body);QI.refreshIcons();
  };

  function bindRowDrag(body){
    body.querySelectorAll('.drag-handle').forEach(function(handle){
      handle.addEventListener('dragstart',function(event){QI.state.dragSrcIdx=parseInt(handle.dataset.idx,10);handle.closest('tr').classList.add('dragging');event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('rowdrag','1');});
      handle.addEventListener('dragend',function(){handle.closest('tr').classList.remove('dragging');clearDragTargets(body);QI.state.dragSrcIdx=null;});
    });
    body.addEventListener('dragover',function(event){
      var source=QI.state.dragSrcIdx,target=event.target.closest('tr[data-idx]');if(source===null||!target)return;var q=QI.getCurrentQuote(),dest=parseInt(target.dataset.idx,10);if(!q||Number.isNaN(dest))return;if(q.items[source].type==='group'&&q.items[dest].type!=='group')return;
      event.preventDefault();clearDragTargets(body);var rect=target.getBoundingClientRect();target.classList.add(event.clientY<rect.top+rect.height/2?'drag-target-above':'drag-target-below');
    });
    body.addEventListener('drop',function(event){
      event.preventDefault();var source=QI.state.dragSrcIdx,target=event.target.closest('tr[data-idx]');if(source===null||!target)return;var dest=parseInt(target.dataset.idx,10),q=QI.getCurrentQuote();if(!q||Number.isNaN(dest)||dest===source){QI.state.dragSrcIdx=null;return;}var rect=target.getBoundingClientRect(),after=event.clientY>=rect.top+rect.height/2;
      if(q.items[source].type==='group'){
        if(q.items[dest].type!=='group'){QI.state.dragSrcIdx=null;return;}var sourceEnd=source+1,targetEnd=dest+1;while(sourceEnd<q.items.length&&q.items[sourceEnd].type!=='group')sourceEnd++;while(targetEnd<q.items.length&&q.items[targetEnd].type!=='group')targetEnd++;var block=q.items.splice(source,sourceEnd-source),at=after?targetEnd:dest;if(at>source)at-=block.length;q.items.splice.apply(q.items,[at,0].concat(block));
      }else{var moved=q.items.splice(source,1)[0],newDest=dest>source?dest-1:dest;if(after)newDest++;q.items.splice(newDest,0,moved);}
      QI.state.dragSrcIdx=null;QI.renderItems();QI.renderSummary();QI.renderGantt();if(QI.state.previewOpen)QI.renderPreview();QI.scheduleAutosave();
    });
  }
  function clearDragTargets(body){body.querySelectorAll('tr').forEach(function(row){row.classList.remove('drag-target-above','drag-target-below');});}

  QI.formatQuantity=function(value){return value.toLocaleString('zh-CN',{maximumSignificantDigits:15});};
  QI.calcTotals=function(q){
    var subtotal=0,quantity=0;
    (q.items||[]).forEach(function(item){
      if(item.type==='group')return;
      var qty=parseFloat(item.qty)||0;
      quantity+=qty;
      subtotal+=qty*(parseFloat(item.price)||0);
    });
    var discount=subtotal*(parseFloat(q.discount)||0)/100,after=subtotal-discount,tax=after*(parseFloat(q.tax)||0)/100;
    return{quantity:quantity,subtotal:subtotal,discount:discount,afterDiscount:after,tax:tax,total:after+tax};
  };
  QI.renderSummary=function(){
    var q=QI.getCurrentQuote(),container=document.getElementById('summary');
    if(!q){container.innerHTML='';return;}
    var total=QI.calcTotals(q),quantity=document.getElementById('items-quantity-total'),cur=QI.esc(q.currency||'¥'),html='';
    if(quantity)quantity.textContent=QI.formatQuantity(total.quantity);
    if(q.showSubtotal!==false)html+='<div class="summary-row"><span class="lbl">小计</span><span>'+cur+money(total.subtotal)+'</span></div>';
    if(total.discount)html+='<div class="summary-row"><span class="lbl">折扣 ('+q.discount+'%)</span><span>-'+cur+money(total.discount)+'</span></div>';
    if(total.tax)html+='<div class="summary-row"><span class="lbl">税费 ('+q.tax+'%)</span><span>'+cur+money(total.tax)+'</span></div>';
    html+='<div class="summary-row total"><span>合计</span><span>'+cur+money(total.total)+'</span></div>';
    container.innerHTML=html;
  };

  QI.renderPaletteChips=function(){var container=document.getElementById('palette-chips');container.innerHTML='';Object.keys(QI.PALETTES).forEach(function(key){var palette=QI.PALETTES[key],button=document.createElement('button');button.type='button';button.className='palette-chip'+(QI.state.palette===key?' active':'');button.title=palette.label;button.setAttribute('aria-label',palette.label);palette.colors.slice(0,5).forEach(function(color){var swatch=document.createElement('span');swatch.className='palette-swatch';swatch.style.background=color;button.appendChild(swatch);});button.addEventListener('click',function(){QI.state.palette=key;QI.renderPaletteChips();QI.renderGantt();if(QI.state.previewOpen)QI.renderPreview();QI.scheduleAutosave();});container.appendChild(button);});};
  QI.renderGantt=function(){
    QI.renderPaletteChips();var q=QI.getCurrentQuote(),canvas=document.getElementById('gantt-canvas'),empty=document.getElementById('gantt-empty');if(!q)return;var items=(q.items||[]).filter(validGanttItem);empty.hidden=items.length>0;if(!items.length){canvas.width=0;canvas.height=0;return;}drawGantt(canvas,items,Math.max(620,120+items.length*18+80));
  };
  function validGanttItem(item){return item.type!=='group'&&item.start&&item.end&&!Number.isNaN(new Date(item.start).getTime())&&!Number.isNaN(new Date(item.end).getTime());}
  function drawGantt(canvas,items,width){
    var dates=[];items.forEach(function(item){dates.push(item.start,item.end);});dates.sort();var min=new Date(dates[0]+'T00:00:00'),max=new Date(dates[dates.length-1]+'T00:00:00'),days=Math.max(1,Math.ceil((max-min)/86400000)+1),row=32,head=30,pad=125,dpr=window.devicePixelRatio||1,height=head+items.length*row+10;
    canvas.width=width*dpr;canvas.height=height*dpr;canvas.style.width=width+'px';canvas.style.height=height+'px';var ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.clearRect(0,0,width,height);ctx.fillStyle='#f5f4f0';ctx.fillRect(0,0,width,height);ctx.fillStyle='#77736b';ctx.font='10px Outfit, sans-serif';
    for(var day=0;day<=days;day++){var x=pad+day/days*(width-pad-20),date=new Date(min.getTime()+day*86400000);if(day===0||date.getDate()===1||day===days){ctx.fillText((date.getMonth()+1)+'/'+date.getDate(),x-10,18);ctx.strokeStyle='#e0ddd6';ctx.beginPath();ctx.moveTo(x,head);ctx.lineTo(x,height);ctx.stroke();}}
    var colors=QI.PALETTES[QI.state.palette].colors;items.forEach(function(item,index){var y=head+index*row,start=(new Date(item.start+'T00:00:00')-min)/86400000,end=Math.max(start,(new Date(item.end+'T00:00:00')-min)/86400000)+1,x1=pad+start/days*(width-pad-20),x2=pad+end/days*(width-pad-20);ctx.fillStyle='#1a1a1a';ctx.font='12px Outfit, sans-serif';ctx.fillText((item.name||'-').slice(0,16),8,y+row/2+4);ctx.fillStyle=colors[index%colors.length];ctx.globalAlpha=.86;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x1,y+7,Math.max(4,x2-x1),18,4);else ctx.rect(x1,y+7,Math.max(4,x2-x1),18);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle='#e0ddd6';ctx.beginPath();ctx.moveTo(0,y+row);ctx.lineTo(width,y+row);ctx.stroke();});
  }
  QI.validGanttItem=validGanttItem;
  QI.money=money;
})();
