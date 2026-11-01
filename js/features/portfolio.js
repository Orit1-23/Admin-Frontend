// js/features/portfolio.js - PAGES['portfolio/*'] + category/project forms
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic } from '../core/utils.js';
import { card, fieldInput, settingsForm } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';

export function pcategoryFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
return '<form data-form="entity" data-entity="pcategories" data-id="'+(item?item.id:'')+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Filter Label</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Label (English)</label><input class="inp" name="name" value="'+v('name')+'" required></div><div class="field"><label>Label (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+v('nameAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Description</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Description (English)</label><textarea class="inp" name="desc" rows="4">'+v('desc')+'</textarea></div><div class="field"><label>Description (Amharic / አማርኛ)</label><textarea class="inp" name="descAm" rows="4">'+v('descAm')+'</textarea></div></div></details><div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Visible on site</span><label class="switch"><input type="checkbox" name="visible" '+(item?(item.visible!==false?'checked':''):'checked')+'><span></span></label></label></div><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function projectFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
const catOpts=state.portfolio.categories.map(c=>({v:c.id,l:c.name}));
const hf=(f,val)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,val)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,item?item[e.k]:'')+hf(a,item?item[a.k]:'')+'</div></details>';
const emptyCatWarn=catOpts.length?'':'<div class="note warnnote" style="margin-bottom:12px">No categories loaded yet — they may still be loading, or the backend is slow. <button type="button" class="btn sm" style="margin-left:8px" data-action="reload-categories">'+ic('reset')+'Reload</button> If they stay empty, add a category in Portfolio → Categories.</div>';
return '<form data-form="entity" data-entity="projects" data-id="'+(item?item.id:'')+'">'+
emptyCatWarn+
ha('Project Title',{k:'title',l:'Title (English)'},{k:'titleAm',l:'Title (Amharic / አማርኛ)'})+
hf({k:'year',l:'Year Label',ph:'2026'},item?item.year:'')+
hf({k:'cat',l:'Category',t:'select',o:catOpts},item?item.cat:'')+
hf({k:'cover',l:'Cover Image',t:'media'},item?item.cover:'')+
hf({k:'gallery',l:'Gallery (one image URL per line — commas also accepted)',t:'textarea',rows:3},item?item.gallery:'')+
hf({k:'videoId',l:'Video URL (YouTube or Vimeo)',ph:'https://vimeo.com/123456789 OR https://youtu.be/dQw4w9WgXcQ'},item?item.videoId:'')+
ha('Project Story',{k:'story',l:'Story (English)',t:'textarea'},{k:'storyAm',l:'Story (Amharic / አማርኛ)',t:'textarea'})+
hf({k:'status',l:'Status',t:'select',o:[{v:'published',l:'Published'},{v:'draft',l:'Draft'}]},item?item.status:'')+
'<div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
PAGES['portfolio/categories']=()=>entityToolbar('pcategories')+entityList('pcategories')+'<div class="note" style="margin-top:14px">These drive the client filter pills (All / Weddings / Portraits / Commercial / Video).</div>';
PAGES['portfolio/projects']=()=>{
const _projects=Array.isArray(state.portfolio.projects)?state.portfolio.projects:[];
const _cats=Array.isArray(state.portfolio.categories)?state.portfolio.categories:[];
const _catName=id=>{const c=_cats.find(x=>String(x.id)===String(id));return c?c.name:(id||'—');};
const _published=_projects.filter(p=>p.status==='published');
const _cards=_published.map(p=>{
    const _gc=String(p.gallery||'').split(/[\n,]+/).map(s=>s.trim()).filter(Boolean).length;
    const _hasVideo=!!String(p.videoId||'').trim();
    const _videoBadge=_hasVideo?'<span style="position:absolute;top:8px;left:8px;background:rgba(96,165,250,.92);color:#050A14;font:700 9.5px var(--fb);letter-spacing:.06em;text-transform:uppercase;padding:3px 9px;border-radius:999px;pointer-events:none;z-index:2">'+ic('video')+' Video</span>':'';
    return '<div style="break-inside:avoid;margin-bottom:12px;border-radius:14px;overflow:hidden;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.10);cursor:pointer;position:relative" data-action="project-preview" data-id="'+esc(p.id)+'">'+
        _videoBadge+
        (p.cover?'<img src="'+esc(p.cover)+'" style="width:100%;display:block" alt="">':'<div style="aspect-ratio:4/3;background:rgba(255,255,255,.05);display:grid;place-items:center;color:var(--mut2);font-size:11px">No cover</div>')+
        '<div style="padding:10px 12px">'+
            '<div style="font-size:12px;color:#fff;font-weight:700;margin-bottom:2px">'+esc(p.title||'Untitled')+'</div>'+
            '<div style="font-size:10px;color:var(--gold);text-transform:uppercase;letter-spacing:.08em">'+esc(_catName(p.cat))+' · '+esc(p.year||'')+'</div>'+
            (_gc>0?'<div style="font-size:9.5px;color:var(--mut2);margin-top:3px">'+_gc+' gallery image(s)</div>':'')+
        '</div>'+
    '</div>';
}).join('');
 const _previewHtml=_published.length
    ?'<div style="columns:2;column-gap:12px">'+_cards+'</div>'
    :'<div class="empty">No published projects yet. Publish a project to see it here.</div>';
return entityToolbar('projects')+entityList('projects')+
    '<div style="margin-top:18px">'+card('Live Preview (published projects)','<div class="note gold" style="margin-bottom:12px">Masonry preview of what visitors see on the Portfolio page. Click any tile to preview the modal.</div>'+_previewHtml)+'</div>';
};
