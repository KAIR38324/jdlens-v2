const searchDialog=document.querySelector('#search-dialog');
const searchInput=document.querySelector('#guide-search');
const results=document.querySelector('#search-results');
const status=document.querySelector('#search-status');
let indexPromise;
let querySequence=0;
const normalized=s=>String(s).normalize('NFKC').toLowerCase().trim();
async function renderSearch(){
 const sequence=++querySequence;
 const query=normalized(searchInput.value);
 status.textContent=query?'正在查找…':'常用操作';
 try{
  indexPromise??=fetch('/search-index.json').then(r=>{if(!r.ok)throw Error('index unavailable');return r.json();}).catch(error=>{indexPromise=undefined;throw error;});
  const index=await indexPromise;
  if(sequence!==querySequence)return;
  const tokens=query.split(/\s+/u).filter(Boolean);
  const matches=index.map(item=>({...item,score:tokens.reduce((n,t)=>n+(normalized(item.title).includes(t)?6:0)+(normalized(item.chapter).includes(t)?3:0),0)})).filter(item=>!tokens.length||tokens.every(t=>normalized(item.title+' '+item.chapter+' '+item.text).includes(t))).sort((a,b)=>b.score-a.score).slice(0,12);
  results.replaceChildren();
  status.textContent=query?(matches.length?`找到 ${matches.length}${matches.length===12?' 条以上':' 条'}相关内容`:'没有找到相关内容。试试“导入”“母版”或“备份”，也可以从目录逐章阅读。'):'常用操作 · 输入关键词查找具体步骤';
  for(const item of matches){
   const link=document.createElement('a');link.href=item.url;
   const meta=document.createElement('span');meta.textContent=item.chapter+(item.preview?' · 开发预览':'');
   const title=document.createElement('h3');title.textContent=item.title;
   const snippet=document.createElement('p');snippet.className='result-snippet';
   const text=item.text;const first=tokens.length?Math.max(0,normalized(text).indexOf(tokens[0])-14):0;
   snippet.textContent=(first?'…':'')+text.slice(first,first+100)+(text.length>first+100?'…':'');
   link.append(meta,title,snippet);results.append(link);
  }
 }catch{if(sequence!==querySequence)return;results.replaceChildren();status.textContent='搜索暂时不可用，请从使用指南目录查找。';}
}
function openSearch(){if(searchDialog.open)return;searchDialog.showModal();searchInput.focus();void renderSearch();}
document.querySelectorAll('[data-search-open]').forEach(b=>b.addEventListener('click',openSearch));
searchInput.addEventListener('input',renderSearch);
document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}});
const imageDialog=document.querySelector('#image-dialog');
const imageCaption=document.querySelector('#image-caption');
let expandedImage;
document.querySelectorAll('[data-image]').forEach(button=>button.addEventListener('click',()=>{
 if(!expandedImage){
  expandedImage=document.createElement('img');
  imageCaption.before(expandedImage);
 }
 expandedImage.src=button.dataset.image;
 expandedImage.alt=button.dataset.caption;
 imageCaption.textContent=button.dataset.caption;
 imageDialog.showModal();
}));
for(const dialog of [searchDialog,imageDialog])dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
const menuButton=document.querySelector('.menu-toggle');
const menu=document.querySelector('#mobile-menu');
function closeMenu(){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');}
menuButton.addEventListener('click',()=>{const opening=menu.hidden;menu.hidden=!opening;menuButton.setAttribute('aria-expanded',String(opening));});
menu.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){if(searchDialog.open){event.preventDefault();searchDialog.close();}if(imageDialog.open){event.preventDefault();imageDialog.close();}closeMenu();}});
const chapterMenu=document.querySelector('.chapter-menu');
if(chapterMenu&&matchMedia('(max-width: 620px)').matches)chapterMenu.open=false;
