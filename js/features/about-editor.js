import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, PH_OPTS } from '../core/utils.js';
import { card, fieldInput, settingsForm, galleryManager } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';
// js/features/about-editor.js - PAGES['about/*'] - Story, Team, Studio, FAQ + their entity forms
// (split from the original Admin-Frontend/js/script.js - logic unchanged)

export function valueCardFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
return '<form data-form="entity" data-entity="valueCards" data-id="'+(item?item.id:'')+'"><div class="field"><label>Phosphor Icon</label>'+fieldInput({k:'icon',t:'select',o:PH_OPTS},item?item.icon:'')+'</div><details class="hero-acc"><summary class="hero-acc-h"><span>Title</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Title (English)</label><input class="inp" name="name" value="'+v('name')+'" required></div><div class="field"><label>Title (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+v('nameAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Description</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Description (English)</label><textarea class="inp" name="desc" rows="4">'+v('desc')+'</textarea></div><div class="field"><label>Description (Amharic / አማርኛ)</label><textarea class="inp" name="descAm" rows="4">'+v('descAm')+'</textarea></div></div></details><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function milestoneFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
return '<form data-form="entity" data-entity="milestones" data-id="'+(item?item.id:'')+'"><div class="field"><label>Year</label><input class="inp" name="year" value="'+v('year')+'" required></div><details class="hero-acc"><summary class="hero-acc-h"><span>Title</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Title (English)</label><input class="inp" name="title" value="'+v('title')+'" required></div><div class="field"><label>Title (Amharic / አማርኛ)</label><input class="inp" name="titleAm" value="'+v('titleAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Description</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Description (English)</label><textarea class="inp" name="desc" rows="4">'+v('desc')+'</textarea></div><div class="field"><label>Description (Amharic / አማርኛ)</label><textarea class="inp" name="descAm" rows="4">'+v('descAm')+'</textarea></div></div></details><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function teamFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
return '<form data-form="entity" data-entity="team" data-id="'+(item?item.id:'')+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Name (English)</label><input class="inp" name="name" value="'+v('name')+'" required></div><div class="field"><label>Name (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+v('nameAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Role</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Role (English)</label><input class="inp" name="role" value="'+v('role')+'" required></div><div class="field"><label>Role (Amharic / አማርኛ)</label><input class="inp" name="roleAm" value="'+v('roleAm')+'"></div></div></details><div class="field"><label>Profile Photo</label>'+fieldInput({k:'photo',t:'media'},item?item.photo:'')+'</div><details class="hero-acc"><summary class="hero-acc-h"><span>Bio</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Bio (English)</label><textarea class="inp" name="bio" rows="4">'+v('bio')+'</textarea></div><div class="field"><label>Bio (Amharic / አማርኛ)</label><textarea class="inp" name="bioAm" rows="4">'+v('bioAm')+'</textarea></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Specialty Tags</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Specialty (English)</label><input class="inp" name="specialty" value="'+v('specialty')+'"></div><div class="field"><label>Specialty (Amharic / አማርኛ)</label><input class="inp" name="specialtyAm" value="'+v('specialtyAm')+'"></div></div></details><div class="field"><label>Social Link</label><input class="inp" name="social" value="'+v('social')+'"></div><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function gearFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
return '<form data-form="entity" data-entity="gear" data-id="'+(item?item.id:'')+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Equipment Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Equipment (English)</label><input class="inp" name="name" value="'+v('name')+'" required></div><div class="field"><label>Equipment (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+v('nameAm')+'"></div></div></details><div class="field"><label>Category</label>'+fieldInput({k:'cat',t:'select',o:[{v:'Camera',l:'Camera'},{v:'Lens',l:'Lens'},{v:'Lighting',l:'Lighting'},{v:'Audio',l:'Audio'},{v:'Support',l:'Support'}]},item?item.cat:'')+'</div><div class="field"><label>Image</label>'+fieldInput({k:'img',t:'media'},item?item.img:'')+'</div><details class="hero-acc"><summary class="hero-acc-h"><span>Description</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Description (English)</label><textarea class="inp" name="desc" rows="4">'+v('desc')+'</textarea></div><div class="field"><label>Description (Amharic / አማርኛ)</label><textarea class="inp" name="descAm" rows="4">'+v('descAm')+'</textarea></div></div></details><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
export function faqFormHtml(item){
const v=k=>item?esc(item[k]||''):'';
return '<form data-form="entity" data-entity="faqs" data-id="'+(item?item.id:'')+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Question</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Question (English)</label><input class="inp" name="q" value="'+v('q')+'" required></div><div class="field"><label>Question (Amharic / አማርኛ)</label><input class="inp" name="qAm" value="'+v('qAm')+'"></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Answer</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Answer (English)</label><textarea class="inp" name="a" rows="4">'+v('a')+'</textarea></div><div class="field"><label>Answer (Amharic / አማርኛ)</label><textarea class="inp" name="aAm" rows="4">'+v('aAm')+'</textarea></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Category Tag</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Category (English)</label><input class="inp" name="cat" value="'+v('cat')+'"></div><div class="field"><label>Category (Amharic / አማርኛ)</label><input class="inp" name="catAm" value="'+v('catAm')+'"></div></div></details><div class="modal-f" style="margin:16px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="button" data-action="modal-save">'+ic('check')+'Save</button></div></form>';
}
PAGES['about/story']=()=>{
const cur=state.about.story;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,cur[e.k])+hf(a,cur[a.k])+'</div></details>';
const storyForm='<form data-form="settings" data-path="about.story">'+
ha('Page Heading',{k:'heading',l:'Heading (English)'},{k:'headingAm',l:'Heading (Amharic / አማርኛ)'})+
ha('Mission Paragraph',{k:'mission',l:'Mission (English)',t:'textarea'},{k:'missionAm',l:'Mission (Amharic / አማርኛ)',t:'textarea'})+
ha('Slogan / Tagline',{k:'tagline',l:'Slogan (English)'},{k:'taglineAm',l:'Slogan (Amharic / አማርኛ)'})+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
return '<div class="grid g2" style="align-items:start">'+card('Our Story',storyForm)+card('Value Cards (Precision / Artistry / Connection)',entityToolbar('valueCards')+entityList('valueCards'))+'</div>';
};
PAGES['about/team']=()=>{
const team=Array.isArray(state.about.team)?state.about.team:[];
const previewCards=team.map(m=>{
    const name=esc(m.name||'');
    const role=esc(m.role||'');
    const spec=esc(m.specialty||'');
    const photo=m.photo?'<img src="'+esc(m.photo)+'" alt="'+name+'" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">':'';
    return '<div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10);border-radius:20px;overflow:hidden">'+
        '<div style="aspect-ratio:1/1;background:rgba(255,255,255,.04);position:relative;overflow:hidden">'+photo+'</div>'+
        '<div style="padding:14px">'+
            '<div style="font-family:var(--fd);font-size:15px;color:#fff;font-weight:700;margin-bottom:3px">'+(name||'<span style="color:var(--mut2)">No name</span>')+'</div>'+
            '<div style="color:var(--gold);font-size:11.5px;font-weight:600;margin-bottom:5px">'+role+'</div>'+
            (spec?'<div style="color:var(--mut2);font-size:10px;letter-spacing:.1em;text-transform:uppercase">'+spec+'</div>':'')+
        '</div>'+
    '</div>';
}).join('');
const previewHtml=team.length
    ?'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px">'+previewCards+'</div>'
    :'<div class="empty">No team members yet. Add one above to see the preview.</div>';
return entityToolbar('team')+entityList('team')+
    '<div class="note" style="margin-top:14px">Display order on the About page follows this list. Use up / down to reorder.</div>'+
    '<div style="margin-top:18px">'+card('Live Preview (matches the client About page)',previewHtml)+'</div>';
};
PAGES['about/studio']=()=>{
const cur=state.about.studio||{};
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,e,a)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf(e,cur[e.k])+hf(a,cur[a.k])+'</div></details>';
const gearForm='<form data-form="settings" data-path="about.studio">'+
ha('Gear Section Heading',{k:'heading',l:'Heading (English)'},{k:'headingAm',l:'Heading (Amharic / አማርኛ)'})+
ha('Studio Description',{k:'description',l:'Description (English)',t:'textarea'},{k:'descriptionAm',l:'Description (Amharic / አማርኛ)',t:'textarea'})+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
const photosForm='<form data-form="settings" data-path="about.studio">'+
ha('Photos Section Heading',{k:'photosHeading',l:'Heading (English)'},{k:'photosHeadingAm',l:'Heading (Amharic / አማርኛ)'})+
ha('Photos Section Description',{k:'photosDescription',l:'Description (English)',t:'textarea'},{k:'photosDescriptionAm',l:'Description (Amharic / አማርኛ)',t:'textarea'})+
galleryManager('about.studio.photos',state.about.studio.photos||[])+
'<button class="btn primary" type="submit" style="margin-top:12px">'+ic('check')+'Save Changes</button></form>';
const _stPhotos=Array.isArray(cur.photos)?cur.photos:[];
const _stPhotosHtml=_stPhotos.length
  ?_stPhotos.map(url=>'<div style="aspect-ratio:1/1;border-radius:14px;overflow:hidden;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10)"><img src="'+esc(url)+'" style="width:100%;height:100%;object-fit:cover" alt="Studio"></div>').join('')
  :'';
const _stGear=Array.isArray(cur.gear)?cur.gear:[];
const _stGearHtml=_stGear.map(g=>'<div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10);border-radius:14px;overflow:hidden"><div style="aspect-ratio:1/1;background:rgba(255,255,255,.04);position:relative">'+(g.img?'<img src="'+esc(g.img)+'" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" alt="'+esc(g.name||'')+'">':'')+'</div><div style="padding:10px"><div style="font-size:12px;color:#fff;font-weight:700;margin-bottom:3px">'+esc(g.name||'')+'</div><div style="font-size:10px;color:var(--gold);text-transform:uppercase;letter-spacing:.1em;margin-bottom:4px">'+esc(g.cat||'')+'</div><div style="font-size:10.5px;color:var(--mut2)">'+esc(g.desc||'')+'</div></div></div>').join('');
const _studioPreview='<div style="padding:16px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:14px">'
  +(cur.heading?'<h3 style="font-family:var(--fd);font-size:20px;color:#fff;font-weight:700;text-align:center;margin-bottom:10px">'+esc(cur.heading)+'</h3>':'')
  +(cur.description?'<p style="color:var(--mut);text-align:center;font-size:12.5px;max-width:520px;margin:0 auto 18px">'+esc(cur.description)+'</p>':'')
  +(_stGear.length?'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;margin-bottom:18px">'+_stGearHtml+'</div>':'')
  +(cur.photosHeading?'<h4 style="font-family:var(--fd);font-size:15px;color:#fff;font-weight:700;text-align:center;margin-bottom:8px">'+esc(cur.photosHeading)+'</h4>':'')
  +(cur.photosDescription?'<p style="color:var(--mut);text-align:center;font-size:12px;max-width:460px;margin:0 auto 14px">'+esc(cur.photosDescription)+'</p>':'')
  +(_stPhotos.length?'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px">'+_stPhotosHtml+'</div>':'<div class="empty">No studio photos yet.</div>')
  +'</div>';
return '<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);align-items:start">'+
  '<div style="display:flex;flex-direction:column;gap:18px;min-width:0">'+card('Studio & Gear',gearForm)+card('Studio Photos',photosForm)+'</div>'+
  '<div style="display:flex;flex-direction:column;gap:18px;min-width:0">'+card('Gear List',entityToolbar('gear')+entityList('gear'))+'</div>'+
'</div>'+
'<div style="margin-top:18px">'+card('Live Preview (matches the client About page)',_studioPreview)+'</div>';
};
PAGES['about/faq']=()=>{
const cur=state.about.story;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,fields)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+fields.map(f=>hf(f,cur[f.k])).join('')+'</div></details>';
const headingForm='<form data-form="settings" data-path="about.story">'+
ha('Section Heading',[
    {k:'faqHeading',l:'Heading (English)'},
    {k:'faqHeadingAm',l:'Heading (Amharic / አማርኛ)'}
])+
'<button class="btn primary" type="submit">'+ic('check')+'Save Heading</button></form>';
return card('FAQ Section Heading',headingForm)+
'<div class="note" style="margin-top:18px">'+ic('mail')+' FAQ Manager: add, edit, and manage frequently asked questions shown on the client About page. Amharic fields are used when the visitor switches the site to Amharic.</div>'+
entityToolbar('faqs')+entityList('faqs');
};
