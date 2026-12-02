(function(){
  'use strict';

  var QI=window.QI;
  function safeName(q,extension){var name=(q.title||'报价单').replace(/[\\/:*?"<>|]/g,'-').trim()||'报价单';return name+'-'+(q.date||QI.localDate())+'.'+extension;}
  async function capturePages(q,orientation,scale){
    if(!window.html2canvas)throw new Error('图片组件未加载，请刷新页面后重试。');
    var container=document.createElement('div');
    container.className='pv-export';
    container.setAttribute('aria-hidden','true');
    document.body.appendChild(container);
    try{
      var wrapper=await QI.buildDocument(q,container,orientation),pages=Array.from(wrapper.children),results=[];
      for(var index=0;index<pages.length;index++){
        QI.showToast('正在生成第 '+(index+1)+' / '+pages.length+' 页');
        results.push(await window.html2canvas(pages[index],{scale:scale,useCORS:true,backgroundColor:'#ffffff',logging:false,imageTimeout:12000}));
      }
      return results;
    }finally{container.remove();}
  }

  async function exportDocument(format){
    var q=QI.captureCurrentForm();
    if(!q){QI.showAlert('无法导出','请先创建一份报价单。');return;}
    if(format==='pdf'&&!window.jspdf?.jsPDF){QI.showAlert('PDF 组件未加载','请检查网络后刷新页面再试。');return;}
    var pdfButton=document.getElementById('btn-export-pdf'),pngButton=document.getElementById('btn-export-png');
    var orientation=QI.state.orientation,name=safeName(q,format),studio=QI.getStudioForQuote(q);
    pdfButton.disabled=pngButton.disabled=true;
    try{
      var canvases=await capturePages(QI.clone(q),orientation,format==='pdf'?2.2:2);
      if(format==='pdf'){
        var landscape=orientation==='landscape',pdf=new window.jspdf.jsPDF({orientation:orientation,unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
        canvases.forEach(function(canvas,index){if(index)pdf.addPage('a4',orientation);pdf.addImage(canvas.toDataURL('image/jpeg',.94),'JPEG',0,0,landscape?297:210,landscape?210:297,undefined,'FAST');});
        pdf.setProperties({title:q.title||'报价单',subject:q.hidePrices?'工作记录':'报价单',author:studio.name||'Quote It',creator:'Quote It'});
        pdf.save(name);
      }else{
        var gap=32,width=canvases[0].width;
        var height=canvases.reduce(function(sum,canvas){return sum+canvas.height;},0)+gap*(canvases.length-1);
        var output=document.createElement('canvas');output.width=width;output.height=height;
        var ctx=output.getContext('2d');ctx.fillStyle='#e8e6e0';ctx.fillRect(0,0,width,height);
        var y=0;canvases.forEach(function(canvas){ctx.drawImage(canvas,0,y);y+=canvas.height+gap;});
        var link=document.createElement('a');link.download=name;link.href=output.toDataURL('image/png');
        if(link.href==='data:,')throw new Error('页面太多，超出单张 PNG 的尺寸限制。请导出 PDF。');
        link.click();
      }
      QI.showToast(format.toUpperCase()+' 已下载');
    }catch(error){QI.showAlert('导出失败',error.message);}
    finally{pdfButton.disabled=pngButton.disabled=false;}
  }
  QI.exportPDF=function(){return exportDocument('pdf');};
  QI.exportPNG=function(){return exportDocument('png');};

  QI.uploadSeal=function(){
    var input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.addEventListener('change',function(event){var file=event.target.files[0];if(!file)return;if(file.size>8*1024*1024){QI.showAlert('图片过大','请选择小于 8 MB 的签章图片。');return;}var reader=new FileReader();reader.onload=function(loadEvent){var image=new Image();image.onload=function(){var max=900,ratio=Math.min(1,max/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*ratio);canvas.height=Math.round(image.height*ratio);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);var q=QI.getCurrentQuote();if(!q)return;q.sealImg=canvas.toDataURL('image/png');q.sealSize=q.sealSize||120;QI.scheduleAutosave();if(QI.state.previewOpen){QI.renderPreviewToolbar();QI.renderPreview();}QI.showToast('签章已加入报价单');};image.src=loadEvent.target.result;};reader.readAsDataURL(file);});input.click();
  };
  QI.removeSeal=function(){var q=QI.getCurrentQuote();if(!q)return;delete q.sealImg;delete q.sealSize;QI.scheduleAutosave();QI.renderPreviewToolbar();QI.renderPreview();QI.showToast('签章已移除');};
  QI.setSealSize=function(size){var q=QI.getCurrentQuote();if(!q)return;q.sealSize=parseInt(size,10)||120;QI.scheduleAutosave();QI.renderPreview();};

  QI.backupJSON=async function(){
    QI.flushAutosave();var q=QI.getCurrentQuote();if(!q){QI.showAlert('无法备份','请先创建一份报价单。');return;}var data={format:'quoteit-quote',version:3,exportedAt:new Date().toISOString(),quote:q,studio:QI.getStudioForQuote(q)},json=JSON.stringify(data,null,2),fileName=safeName(q,'json').replace(/^/,'quoteit-');
    if(window.showSaveFilePicker){try{var handle=await window.showSaveFilePicker({suggestedName:fileName,types:[{description:'Quote It JSON 备份',accept:{'application/json':['.json']}}]}),writable=await handle.createWritable();await writable.write(new Blob([json],{type:'application/json'}));await writable.close();QI.showToast('JSON 备份已保存');return;}catch(error){if(error.name==='AbortError')return;}}
    var url=URL.createObjectURL(new Blob([json],{type:'application/json'})),link=document.createElement('a');link.download=fileName;link.href=url;link.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);QI.showToast('JSON 备份已下载');
  };

  function extractImported(data){
    if(data&&data.format==='quoteit-quote'&&data.quote)return[{quote:data.quote,studio:data.studio||data.quote.studioSnapshot||null}];
    if(data&&data.id&&typeof data==='object')return[{quote:data,studio:data.studioSnapshot||null}];
    if(data&&data['qi-quotes']!==undefined){var stored=data['qi-quotes'];if(typeof stored==='string')stored=JSON.parse(stored);if(Array.isArray(stored))return stored.map(function(q){return{quote:q,studio:q.studioSnapshot||null};});}
    return[];
  }
  function chooseImported(entries){if(entries.length===1){chooseTarget(entries[0]);return;}QI.showSelect('选择报价','这份备份包含 '+entries.length+' 份报价，请选择一份。',entries.map(function(entry,index){var q=entry.quote||{};return{value:String(index),label:(q.title||'未命名报价')+(q.number?' / '+q.number:'')};}),function(value){chooseTarget(entries[parseInt(value,10)]);});}
  function chooseTarget(entry){var current=QI.getCurrentQuote(),buttons=[{label:'取消'},{label:'导入为新报价',onClick:function(){applyImported(entry,false);}}];if(current)buttons.push({label:'覆盖当前报价',primary:true,onClick:function(){applyImported(entry,true);}});QI.showModal('导入报价',current?'请选择载入方式。其他报价和文件夹不会受影响。':'当前没有打开的报价，将导入为一份新报价。',{buttons:buttons});}
  function registerStudio(studio){
    if(!studio||typeof studio!=='object')return QI.state.activeStudioId;var found=QI.state.studios.find(function(item){return item.name===studio.name&&item.email===studio.email;});if(found)return found.id;var copy=QI.clone(studio);copy.id=QI.uid('s');copy.label=copy.label||copy.name||'导入的工作室';QI.state.studios.push(copy);return copy.id;
  }
  function applyImported(entry,replace){
    QI.flushAutosave();var imported=QI.clone(entry.quote||{});if(!Array.isArray(imported.items))imported.items=[];var studio=entry.studio||imported.studioSnapshot;if(studio){imported.studioProfileId=registerStudio(studio);delete imported.studioSnapshot;}var current=QI.getCurrentQuote();
    if(replace&&current){imported.id=current.id;imported.folder=current.folder||null;QI.state.quotes[QI.state.quotes.findIndex(function(q){return q.id===current.id;})]=imported;}else{imported.id=QI.uid('q');imported.folder=null;QI.state.quotes.push(imported);}QI.state.currentId=imported.id;QI.fillForm(imported);QI.renderWorkspace();QI.persistState({manual:true});QI.showToast(replace&&current?'当前报价已替换':'已导入为新报价');
  }
  QI.importJSON=function(){var input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.addEventListener('change',function(event){var file=event.target.files[0];if(!file)return;var reader=new FileReader();reader.onload=function(loadEvent){try{var entries=extractImported(JSON.parse(loadEvent.target.result));if(!entries.length){QI.showAlert('文件格式错误','没有找到可导入的报价数据。');return;}chooseImported(entries);}catch(error){QI.showAlert('文件格式错误','无法读取这份备份，请确认文件来自 Quote It。');}};reader.readAsText(file);});input.click();};

  function encodePayload(value){var bytes=new TextEncoder().encode(JSON.stringify(value)),binary='',step=8192;for(var index=0;index<bytes.length;index+=step)binary+=String.fromCharCode.apply(null,bytes.subarray(index,index+step));return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
  function decodePayload(value){var base=value.replace(/-/g,'+').replace(/_/g,'/');while(base.length%4)base+='=';var binary=atob(base),bytes=new Uint8Array(binary.length);for(var index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);return JSON.parse(new TextDecoder().decode(bytes));}
  function shareHash(payload){if(window.LZString)return'#viewz='+window.LZString.compressToEncodedURIComponent(JSON.stringify(payload));return'#view='+encodePayload(payload);}
  function decodeShareHash(hash){if(hash.startsWith('#viewz=')&&window.LZString){var text=window.LZString.decompressFromEncodedURIComponent(hash.slice(7));if(!text)throw new Error('分享数据无法解压');return JSON.parse(text);}if(hash.startsWith('#view='))return decodePayload(hash.slice(6));throw new Error('不是有效的分享链接');}
  function shortenWithIsGd(longUrl){
    return new Promise(function(resolve,reject){var callback='quoteItShort_'+Date.now().toString(36)+Math.random().toString(36).slice(2),script=document.createElement('script'),done=false,timer=setTimeout(function(){finish(new Error('短链服务响应超时'));},QI.CONFIG.shareTimeout);function finish(error,url){if(done)return;done=true;clearTimeout(timer);delete window[callback];script.remove();if(error)reject(error);else resolve(url);}window[callback]=function(data){if(data&&data.shorturl)finish(null,data.shorturl);else finish(new Error(data&&data.errormessage||'短链服务不可用'));};script.onerror=function(){finish(new Error('无法连接短链服务'));};script.src='https://is.gd/create.php?format=json&callback='+encodeURIComponent(callback)+'&url='+encodeURIComponent(longUrl);document.head.appendChild(script);});
  }
  async function shortenUrl(longUrl){
    try{
      var clckResponse=await fetch('https://clck.ru/--?url='+encodeURIComponent(longUrl),{headers:{Accept:'text/plain'}});
      if(clckResponse.ok){var clckUrl=(await clckResponse.text()).trim();if(/^https:\/\/clck\.ru\/[A-Za-z0-9_-]+$/.test(clckUrl))return clckUrl;}
    }catch(error){}
    try{
      var tinyResponse=await fetch('https://tinyurl.com/api-create.php?url='+encodeURIComponent(longUrl),{headers:{Accept:'text/plain'}});
      if(tinyResponse.ok){var tinyUrl=(await tinyResponse.text()).trim();if(/^https:\/\/tinyurl\.com\/[A-Za-z0-9_-]+$/.test(tinyUrl))return tinyUrl;}
    }catch(error){}
    try{
      var response=await fetch('https://da.gd/s?url='+encodeURIComponent(longUrl),{headers:{Accept:'text/plain'}});
      if(!response.ok)throw new Error('da.gd 返回 '+response.status);var shortUrl=(await response.text()).trim();
      if(!/^https:\/\/da\.gd\/[A-Za-z0-9_-]+$/.test(shortUrl))throw new Error('da.gd 返回内容无效');return shortUrl;
    }catch(error){return shortenWithIsGd(longUrl);}
  }
  function setShareBar(url,state){var bar=document.getElementById('share-bar');bar.hidden=false;document.getElementById('share-url-text').textContent=url;document.getElementById('share-state').textContent=state;}
  async function copyText(text){if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text);var area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();document.execCommand('copy');area.remove();}
  QI.createShareLink=async function(){
    QI.flushAutosave();
    var q=QI.getCurrentQuote();if(!q)return;
    var copy=QI.clone(q),studio=QI.clone(QI.getStudioForQuote(q)),sealRemoved=!!copy.sealImg;
    var thumbnailsRemoved=copy.items.some(function(item){return !!item.thumbnail;}),omitted=[sealRemoved?'签章':'',thumbnailsRemoved?'缩略图':''].filter(Boolean).join('、');
    copy.items.forEach(function(item){delete item.thumbnail;});
    delete copy.sealImg;delete copy.sealSize;
    if(copy.hidePrices){
      copy.notes=QI.documentNotes(copy,studio);
      delete studio.notes;
      delete copy.studioSnapshot;
      delete copy.tax;delete copy.discount;delete copy.currency;delete copy.expiry;
      (copy.items||[]).forEach(function(item){delete item.price;});
    }
    var payload={format:'quoteit-share',version:3,quote:copy,studio:studio},longUrl=location.href.split('#')[0]+shareHash(payload),cached=QI.getCachedShortLink(longUrl);
    setShareBar('',cached?'正在读取短链':'正在生成短链');
    function isCurrent(){return q===QI.getCurrentQuote()&&!!q.hidePrices===!!copy.hidePrices&&!document.getElementById('share-bar').hidden;}
    try{var url=cached||await shortenUrl(longUrl);if(!isCurrent())return;if(!cached)QI.cacheShortLink(longUrl,url);setShareBar(url,'短链已就绪'+(omitted?'，不含'+omitted:''));await copyText(url);QI.showToast('短链已复制');}
    catch(error){if(!isCurrent())return;setShareBar(longUrl,'短链暂不可用，已使用原链接'+(omitted?'，不含'+omitted:''));await copyText(longUrl);QI.showToast('原始分享链接已复制');}
  };
  QI.copyDisplayedShareLink=async function(){var url=document.getElementById('share-url-text').textContent;if(!url)return;try{await copyText(url);QI.showToast('链接已复制');}catch(error){QI.showAlert('复制失败','请手动选择并复制链接。');}};
  QI.checkSharedView=function(){
    var hash=location.hash;if(!hash.startsWith('#view=')&&!hash.startsWith('#viewz='))return false;try{var parsed=decodeShareHash(hash),q=parsed&&parsed.format==='quoteit-share'?parsed.quote:parsed,studio=parsed&&parsed.format==='quoteit-share'?parsed.studio:null;if(!q||typeof q!=='object')return false;if(studio)q.studioSnapshot=studio;QI.state.sharedMode=true;document.body.classList.add('shared-view');QI.state.quotes=[q];QI.state.currentId=q.id||'shared';q.id=QI.state.currentId;document.getElementById('sidebar').style.display='none';document.getElementById('main').style.display='none';document.getElementById('preview-resize').style.display='none';var panel=document.getElementById('preview-panel');panel.classList.add('open');panel.style.flex='1';panel.style.width='100%';panel.style.minWidth='0';QI.state.previewOpen=true;QI.renderPreviewToolbar();QI.renderPreview();return true;}catch(error){return false;}
  };
})();
