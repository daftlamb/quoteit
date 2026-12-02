(function(){
  'use strict';

  var QI=window.QI=window.QI||{};

  QI.CONFIG={
    storageVersion:3,
    autosaveDelay:450,
    shareTimeout:9000,
    keys:{
      quotes:'qi-quotes',folders:'qi-folders',studios:'qi-studios',activeStudio:'qi-active-studio',
      legacySettings:'qi-settings',columns:'qi-col-vis',palette:'qi-palette',orientation:'qi-orientation',shortLinks:'qi-short-links'
    }
  };

  QI.CATS=['品牌设计','视觉设计','动态设计','插画','摄影','策划','印刷','其他','活动常规类','线上电子类','导视物料类','品牌形象类','会员礼品类'];
  QI.isThumbnail=function(value){return typeof value==='string'&&value.length<=85000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);};
  QI.COLUMNS=[
    {key:'cat',label:'类别'},{key:'qty',label:'数量'},{key:'price',label:'单价'},
    {key:'start',label:'开始'},{key:'end',label:'结束'}
  ];
  QI.PALETTES={
    warm:{label:'暖色',colors:['#8b6f3e','#c0392b','#d35400','#e67e22','#f39c12','#922b21']},
    cool:{label:'冷色',colors:['#2980b9','#16a085','#1abc9c','#2ecc71','#8e44ad','#2c3e50']},
    mono:{label:'单色',colors:['#1a1a1a','#444','#666','#888','#aaa','#333']},
    brand:{label:'品牌',colors:['#8b6f3e','#a07840','#c09050','#6b5030','#4a3820','#d4a870']},
    pastel:{label:'柔和',colors:['#d8a9ad','#91c4d8','#9c89cc','#e8a9c0','#d8d89e','#93c9b5']},
    vivid:{label:'鲜艳',colors:['#d84335','#287fb8','#279b55','#d48c16','#8743a6','#148d82']}
  };
  QI.PAGE_THEMES={
    classic:{label:'经典',accent:'#8b6f3e',heading:'#2b2418',text:'#26231f',muted:'#7d786f',soft:'#f5f2eb',group:'#ece5d8',border:'#ddd7cb'},
    ink:{label:'黑白',accent:'#242424',heading:'#111111',text:'#292929',muted:'#6f6f6f',soft:'#f2f2f2',group:'#e7e7e7',border:'#d7d7d7'},
    ocean:{label:'海岸',accent:'#176b87',heading:'#16384a',text:'#22333b',muted:'#667d86',soft:'#edf6f8',group:'#dbecef',border:'#c9dfe4'},
    forest:{label:'森林',accent:'#356859',heading:'#193d34',text:'#263c36',muted:'#6d8178',soft:'#eef5f1',group:'#dcebe3',border:'#cadfd4'},
    berry:{label:'莓果',accent:'#903658',heading:'#51253a',text:'#3d2a32',muted:'#806d75',soft:'#f8eff3',group:'#f0dfe6',border:'#e4ced7'},
    cobalt:{label:'钴蓝',accent:'#31579b',heading:'#1e345c',text:'#273142',muted:'#6c778c',soft:'#eef2f8',group:'#dfe7f3',border:'#ced9e9'}
  };
  QI.DOCUMENT_PRESETS={
    classic:{label:'经典商务',className:'preset-classic'},
    editorial:{label:'编辑画册',className:'preset-editorial'},
    studio:{label:'现代工作室',className:'preset-studio'},
    compact:{label:'紧凑清单',className:'preset-compact'}
  };

  QI.esc=function(value){
    return String(value==null?'':value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  };
  QI.clone=function(value){return JSON.parse(JSON.stringify(value));};
  QI.uid=function(prefix){return prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,7);};
  QI.localDate=function(date){
    var d=date||new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+day;
  };
})();
