import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic } from '../core/utils.js';
import { card, fieldInput, settingsForm } from '../components/ui-builder.js';
import { entityToolbar, entityList } from '../components/tables.js';
import { openModal, closeModal } from '../components/modal.js';
import { SITE_THEMES, getSiteTheme } from '@shared/site-themes.js';

// js/features/home-editor.js - PAGES['home/*'] - Hero, Curated Work, Proof/Testimonials, About Snippet, Navbar
// (split from the original Admin-Frontend/js/script.js - logic unchanged)

PAGES['home/hero']=()=>{
const overlay=state.home.hero.overlay||0;
const cur=state.home.hero;
const heroField=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const heroAcc=(title,fields)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(title)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+fields.map(f=>heroField(f,cur[f.k])).join('')+'</div></details>';
const ROUTE_OPTIONS=[
    {v:'home',l:'Home'},
    {v:'about',l:'About'},
    {v:'portfolio',l:'Portfolio'},
    {v:'services',l:'Services'},
    {v:'academy',l:'Academy'},
    {v:'shop',l:'Shop & Rental'}
];
const heroForm='<form data-form="settings" data-path="home.hero">'+
heroField({k:'outlineWord',l:'Outline Word (stroke text)'},cur.outlineWord)+
heroField({k:'solidWord',l:'Solid Word (light text)'},cur.solidWord)+
heroAcc('Book Now Button',[
    {k:'bookNowLabel',l:'Label (English)'},
    {k:'bookNowLabelAm',l:'Label (Amharic / አማርኛ)'},
    {k:'bookNowTarget',l:'Target (page to open)',t:'select',o:ROUTE_OPTIONS}
])+
heroAcc('"View Portfolio" Button',[
    {k:'viewPortfolioLabel',l:'Label (English)'},
    {k:'viewPortfolioLabelAm',l:'Label (Amharic / አማርኛ)'},
    {k:'viewPortfolioTarget',l:'Target (page to open)',t:'select',o:ROUTE_OPTIONS}
])+
'<input type="hidden" name="bookNowTargetAm" value="">'+
'<input type="hidden" name="viewPortfolioTargetAm" value="">'+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
return '<div class="grid g2" style="align-items:start">'+
card('Hero Content',heroForm)+
card('Live Preview','<div style="border-radius:24px;overflow:hidden;position:relative;min-height:420px;background:radial-gradient(60% 50% at 50% 100%, rgba(193,141,81,.35), rgba(193,141,81,0) 70%), linear-gradient(180deg,#04070f,#0A1220)"><div style="position:absolute;inset:0;background:linear-gradient(to bottom,transparent,rgba(5,10,20,'+(overlay/100)+'))"></div><div style="position:relative;padding:60px 30px;text-align:center"><div class="micro" style="margin-bottom:14px;color:#9ca3af">'+esc(state.home.hero.eyebrow)+'</div><div class="fd" style="font-size:56px;line-height:.85;text-transform:uppercase;color:transparent;-webkit-text-stroke:2px rgba(248,249,250,.85);font-weight:900">'+esc(state.home.hero.outlineWord)+'</div><div class="fd" style="font-size:38px;font-weight:800;letter-spacing:-.02em;text-transform:uppercase;margin-top:8px;color:#f8f9fa">'+esc(state.home.hero.solidWord)+'</div><div style="margin-top:34px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><span class="btn primary">'+esc(state.home.hero.bookNowLabelAm || state.home.hero.bookNowLabel)+' '+ic('chev')+'</span><span class="btn" style="border-color:rgba(255,255,255,.5)">'+esc(state.home.hero.viewPortfolioLabel)+'</span></div><div style="margin-top:44px;color:#6b7280">'+ic('down')+'</div></div></div>')+
'</div>';
};
export { SITE_THEMES };
PAGES['home/themes']=()=>{
const activeTheme=getSiteTheme(state.settings.brand?.theme);
const cards=SITE_THEMES.map(theme=>{
const active=theme.id===activeTheme.id;
return '<article class="site-theme-card '+(active?'active':'')+'" style="--preview-bg:'+theme.background+';--preview-surface:'+theme.surface+';--preview-accent:'+theme.accent+';--preview-text:'+theme.text+'">'+
'<div class="site-theme-preview" aria-hidden="true"><div class="site-theme-preview-nav"><span></span><i></i></div><div class="site-theme-preview-content"><b></b><span></span><div><i></i><i></i><i></i></div></div></div>'+
'<div class="site-theme-info"><div><h3>'+esc(theme.name)+(active?'<span class="badge ok">Active</span>':'')+'</h3><p>'+esc(theme.description)+'</p></div></div>'+
'<div class="site-theme-swatches" aria-label="Theme palette"><span style="background:'+theme.background+'" title="Background"></span><span style="background:'+theme.surface+'" title="Surface"></span><span style="background:'+theme.accent+'" title="Accent"></span><span style="background:'+theme.accentSoft+'" title="Accent highlight"></span></div>'+
'<button class="btn '+(active?'':'primary')+'" data-action="site-theme-apply" data-theme="'+theme.id+'" '+(active?'disabled':'')+'>'+(active?ic('check')+'Currently Active':ic('palette')+'Apply Theme')+'</button>'+
'</article>';
}).join('');
return '<div class="note gold" style="margin-bottom:16px">Choose a ready-made color palette for the public website. This changes colors only; your content and page layouts stay the same.</div>'+
'<div class="site-theme-grid">'+cards+'</div>';
};
function curatedPreview(){
const c=state.home.curated;
const sel=c.projectIds.map(id=>state.portfolio.projects.find(p=>p.id===id)).filter(Boolean);
const cls=c.layout==='equal'?'cp-equal':(c.layout==='carousel'?'cp-carousel':'cp-large-two');
const custom=c.customWorks.map(w=>'<div class="cp '+(w.id===c.featuredWorkId?'featured':'')+'"><img src="'+esc((w.images||[])[0]||'')+'" alt="" style="object-fit:'+(c.fit||'cover')+'">'+(c.showCaptions?'<div class="cap"><b>'+esc(w.clientName||'Featured work')+'</b>'+(c.showCats?'<span>'+esc((state.portfolio.categories.find(x=>String(x.id)===String(w.category))||{}).name||w.category||'')+'</span>':'')+'</div>':'')+'</div>').join('');
const cards=sel.map((p,i)=>{const img=c.overrides[p.id]||p.cover;const featured=String(p.id)===String(c.featuredWorkId)||(!c.featuredWorkId&&i===0);return '<div class="cp '+(featured?'featured':'')+'"><img src="'+esc(img)+'" alt="" style="object-fit:'+(c.fit||'cover')+'">'+(c.showCaptions?'<div class="cap"><b>'+esc(p.title)+'</b>'+(c.showCats?'<span>'+esc((state.portfolio.categories.find(x=>x.id===p.cat)||{}).name||'')+' · '+esc(p.year||'')+'</span>':'')+'</div>':'')+'</div>';}).join('')+custom;
return '<div class="curated-prev '+cls+'">'+(cards||'<div class="empty" style="grid-column:1/-1">No highlights selected.</div>')+'</div>';
}
export function openCuratedWorkForm(work){
const categories=state.portfolio.categories||[];
const categoryOptions=categories.map(cat=>'<option value="'+esc(cat.id)+'" '+(String(cat.id)===String(work?.category||'')?'selected':'')+'>'+esc(cat.name)+'</option>').join('');
const images=Array.isArray(work?.images)?work.images:[];
const body='<form data-form="curated-work" '+(work?'data-id="'+esc(work.id)+'"':'')+'>'+
'<div class="field"><label>Client Name (optional)</label><input class="inp" name="clientName" maxlength="100" value="'+esc(work?.clientName||'')+'" placeholder="English name"></div>'+
'<div class="field"><label>Client Name (Amharic)</label><input class="inp" name="clientNameAm" maxlength="100" value="'+esc(work?.clientNameAm||'')+'" placeholder="የደንበኛ ስም"></div>'+
'<div class="field"><label>Work Category</label><select class="inp" name="category" required><option value="">Choose a category</option>'+categoryOptions+'</select></div>'+
'<div class="note" style="margin-bottom:12px">Choose one to three images for this work.</div>'+
[0,1,2].map(i=>'<div class="field"><label>Image '+(i+1)+(i===0?' (required)':' (optional)')+'</label>'+fieldInput({k:'image'+(i+1),t:'media'},images[i]||'')+'</div>').join('')+
'<div class="modal-f" style="margin:14px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('check')+(work?'Save Changes':'Add Work')+'</button></div></form>';
openModal('<div class="modal-h"><h3>'+(work?'Edit Curated Work':'Add Curated Work')+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b">'+body+'</div>');
}
PAGES['home/curated']=()=>{
const c=state.home.curated;
const selEntries=c.projectIds.map((id,origIdx)=>({
    id,
    origIdx,
    project: state.portfolio.projects.find(p=>String(p.id)===String(id))
}));
const orphans=selEntries.filter(e=>!e.project);
const rest=state.portfolio.projects.filter(p=>!c.projectIds.includes(p.id));
const _preferredFeaturedId=String(c.featuredWorkId||'');
const _allWorkIds=[
    ...selEntries.filter(e=>e.project).map(e=>String(e.project.id)),
    ...c.customWorks.map(w=>String(w.id))
];
const _derivedFeaturedId=_allWorkIds.includes(_preferredFeaturedId)?_preferredFeaturedId:(_allWorkIds[0]||'');
const customWorks=c.customWorks.map((w,i)=>{
const images=Array.isArray(w.images)?w.images:[];
const imageIndex=images.length?((Number(w.previewIndex)||0)%images.length):0;
const image=images[imageIndex]||'';
const replaceButton=image?'<button class="mini" title="Replace current preview image" aria-label="Replace current preview image" data-action="curated-work-img" data-work="'+i+'" data-image="'+imageIndex+'">'+ic('image')+'</button>':'';
return '<div class="fi additional-work-row"><div class="additional-work-preview">'+
(image?'<img class="additional-work-image" src="'+esc(image)+'" alt="">':'<span class="additional-work-image additional-work-image-empty">'+ic('image')+'</span>')+
(images.length>1?'<button class="additional-work-nav prev" title="Previous image" aria-label="Previous image" data-action="curated-work-image" data-idx="'+i+'" data-direction="-1">'+ic('chev')+'</button><span class="additional-work-count">'+(imageIndex+1)+' / '+images.length+'</span><button class="additional-work-nav next" title="Next image" aria-label="Next image" data-action="curated-work-image" data-idx="'+i+'" data-direction="1">'+ic('chev')+'</button>':'')+
' </div><div class="additional-work-details"><div class="additional-work-heading"><b>'+(w.clientName?esc(w.clientName):'<span class="t">Client name not set</span>')+'</b><div class="row-actions additional-work-primary-actions">'+replaceButton+'<button class="mini" title="Edit work" aria-label="Edit work" data-action="curated-work-edit" data-idx="'+i+'">'+ic('edit')+'</button><button class="mini danger" title="Delete work" aria-label="Delete work" data-action="curated-work-del" data-idx="'+i+'">'+ic('trash')+'</button></div></div>'+(w.clientNameAm?'<div class="t">'+esc(w.clientNameAm)+'</div>':'')+'<div class="t">'+esc((state.portfolio.categories.find(x=>String(x.id)===String(w.category))||{}).name||w.category||'')+' · '+images.length+' image(s)</div>'+(String(w.id)===_derivedFeaturedId?'<span class="badge gold">Large feature</span>':'')+'<div class="row-actions additional-work-order"><button class="mini" title="Move to top (large feature)" data-action="curated-feature" data-idx="'+i+'">'+ic('star')+'</button><button class="mini" title="Move up" data-action="curated-work-up" data-idx="'+i+'">'+ic('up')+'</button><button class="mini" title="Move down" data-action="curated-work-down" data-idx="'+i+'">'+ic('down')+'</button></div></div></div>';
}).join('')||'<div class="empty">No custom works added yet.</div>';
const cur=c;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,fields)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+fields.map(f=>hf(f,cur[f.k])).join('')+'</div></details>';
const ROUTE_OPTIONS=[
    {v:'home',l:'Home'},
    {v:'about',l:'About'},
    {v:'portfolio',l:'Portfolio'},
    {v:'services',l:'Services'},
    {v:'academy',l:'Academy'},
    {v:'shop',l:'Shop & Rental'}
];
const sectionSettings='<form data-form="settings" data-path="home.curated">'+
ha('Section Title',[{k:'title',l:'Title (English)'},{k:'titleAm',l:'Title (Amharic / አማርኛ)'}])+
ha('Section Subtitle',[{k:'subtitle',l:'Subtitle (English)'},{k:'subtitleAm',l:'Subtitle (Amharic / አማርኛ)'}])+
ha('"View All" CTA Button',[
    {k:'ctaLabel',l:'Label (English)'},
    {k:'ctaLabelAm',l:'Label (Amharic / አማርኛ)'},
    {k:'ctaTarget',l:'Target (page to open)',t:'select',o:ROUTE_OPTIONS}
])+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
const _firstWorkId = _derivedFeaturedId;
const _lastIdx = selEntries.length - 1;
const highlightRows = selEntries.map(entry=>{
    const idx = entry.origIdx;
    const p = entry.project;
    const isFirst = idx === 0;
    const isLast = idx === _lastIdx;
    if(!p){
        return '<div class="fi" style="opacity:.65"><div class="fic" style="background:var(--dangerbg);color:var(--danger)">'+ic('x')+'</div><div style="flex:1;min-width:0"><b>Missing project</b> <span class="badge danger">deleted</span><div class="t">The referenced portfolio project no longer exists (ID: '+esc(String(entry.id))+'). Remove this highlight or re-create the project in Portfolio.</div></div><div class="row-actions"><button class="mini danger" data-action="curated-del" data-idx="'+idx+'" title="Remove highlight">'+ic('trash')+'</button></div></div>';
    }
    const ov = c.overrides[p.id];
    const isFeatured = String(p.id) === _firstWorkId;
    const featuredBadge = isFeatured ? '<span class="badge gold">Large feature</span>' : '';
    return '<div class="fi"><img class="thumb" src="'+esc(ov||p.cover)+'" alt=""><div style="flex:1;min-width:0"><b>'+esc(p.title)+'</b> '+(ov?'<span class="badge info">custom image</span>':'')+featuredBadge+'<div class="t">'+esc((state.portfolio.categories.find(x=>x.id===p.cat)||{}).name||'')+' · '+esc(p.year||'')+'</div><div class="t" style="margin-top:3px;color:var(--mut)">'+esc(p.story||'')+'</div></div><div class="row-actions"><button class="mini" title="Replace image" data-action="curated-img" data-idx="'+idx+'">'+ic('image')+'</button>'+(ov?'<button class="mini" title="Reset to project cover" data-action="curated-img-reset" data-idx="'+idx+'">'+ic('reset')+'</button>':'')+'<button class="mini" data-action="curated-up" data-idx="'+idx+'" title="Move up" '+(isFirst?'disabled style="opacity:.35;pointer-events:none"':'')+'>'+ic('up')+'</button><button class="mini" data-action="curated-down" data-idx="'+idx+'" title="Move down" '+(isLast?'disabled style="opacity:.35;pointer-events:none"':'')+'>'+ic('down')+'</button><button class="mini danger" data-action="curated-del" data-idx="'+idx+'" title="Remove">'+ic('x')+'</button></div></div>';
}).join('') || '<div class="empty">No highlights selected.</div>';
const orphanWarning = orphans.length
    ? '<div class="note warnnote" style="margin-bottom:10px">'+ic('bell')+' '+orphans.length+' highlight(s) point to a deleted portfolio project. They still appear on the client using the last saved image, but you should remove them below or re-create the project.</div>'
    : '';
return '<div class="grid g2" style="align-items:start">'+
card('Section Settings',sectionSettings)+
card('Image Layout Settings','<div class="note gold" style="margin-bottom:12px">Controls how highlights render on the client Home page. Use Replace on a highlight to swap its image without touching the project.</div>'+settingsForm('home.curated',[{k:'layout',l:'Grid Layout',t:'select',o:[{v:'large-two',l:'1 Large + 2 Small'},{v:'equal',l:'3 Equal Columns'},{v:'carousel',l:'Horizontal Carousel'}]},{k:'fit',l:'Image Crop / Fit',t:'select',o:[{v:'cover',l:'Cover (crop to fill)'},{v:'contain',l:'Contain (full image)'}]},{k:'showCaptions',l:'Caption Overlay (Title)',t:'toggle'},{k:'showCats',l:'Category + Year in Caption',t:'toggle'}],'Save Changes',true))+
'</div><div class="grid g2" style="margin-top:18px">'+
card('Live Layout Preview',curatedPreview())+
card('Selected Highlights (re-orderable)',orphanWarning+'<div class="feed">'+highlightRows+'</div><div class="field" style="margin-top:14px"><label>Add Project</label><select class="inp" id="curatedAdd"><option value="">Choose…</option>'+rest.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></div><button class="btn" data-action="curated-add">'+ic('plus')+'Add Highlight</button>')+
card('Additional Works','<div class="note gold" style="margin-bottom:12px">Each work can have an optional client name in English and Amharic, a category, and up to three images. Mark one work as the large feature; the others appear smaller.</div><div class="feed">'+customWorks+'</div><button class="btn primary sm" style="display:flex;margin-top:40px" data-action="curated-work-add">'+ic('plus')+'Add Work</button>')+
'</div>';
};
PAGES['home/proof']=()=>{
const logos=state.home.proof.logos.map((l,i)=>{const label=l.title||'Untitled logo';return '<div class="fi logo-row">'+(l.image?'<img class="logo-thumb" src="'+esc(l.image)+'" alt="'+esc(label)+'">':'<span class="logo-thumb logo-thumb-empty" aria-hidden="true">'+ic('image')+'</span>')+'<div style="flex:1;min-width:0"><b>'+esc(l.title||'Logo image')+'</b><div class="t">'+esc((state.portfolio.categories.find(c=>String(c.id)===String(l.category))||{}).name||l.category||'')+'</div></div><div class="row-actions"><button class="mini" title="Edit logo" aria-label="Edit '+esc(label)+'" data-action="logo-edit" data-id="'+esc(l.id)+'">'+ic('edit')+'</button><button class="mini danger" title="Remove logo" aria-label="Remove '+esc(label)+'" data-action="logo-del" data-idx="'+i+'">'+ic('trash')+'</button></div></div>';}).join('')||'<div class="empty">No logos added yet.</div>';
const cur=state.home.proof;
const hf=f=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,cur[f.k])+'</div>';
const headingFields='<details class="hero-acc"><summary class="hero-acc-h"><span>Strip Heading</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+hf({k:'heading',l:'English'})+hf({k:'headingAm',l:'Amharic / አማርኛ'})+'</div></details>';
const proofSettingsForm='<form data-form="settings" data-path="home.proof">'+headingFields+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
return '<div class="grid g2" style="align-items:start">'+
card('Brands Strip',proofSettingsForm+'<div class="sec-title">Client Logos</div><div class="feed">'+logos+'</div><button class="btn primary sm" style="margin-top:12px" data-action="logo-add">'+ic('plus')+'Add Logo</button>')+
card('Testimonials Library','<div class="note gold">Saved testimonials appear on the client Home page. Amharic name, quote, and project fields are shown when visitors switch the site to Amharic. Photos display as round avatars; Pick opens the Media Library without closing this form.</div>'+testimonialsHtml())+'</div>';
};
function testimonialsHtml(){
const _lastIdx=state.testimonials.length-1;
const rows=state.testimonials.map((t,i)=>{
    const isFirst=i===0;
    const isLast=i===_lastIdx;
    return '<div class="fi"><img class="avatar-img" src="'+esc(t.photo||'')+'" alt=""><div style="flex:1;min-width:0"><b>'+esc(t.name)+'</b>'+(t.nameAm?'<div class="t">አማርኛ: '+esc(t.nameAm)+'</div>':'')+'<div class="t" style="margin-top:2px">"'+esc(t.quote||'')+'"</div>'+(t.quoteAm?'<div class="t" style="margin-top:2px">"'+esc(t.quoteAm)+'"</div>':'')+'<div class="t">'+esc(t.project||'')+(t.projectAm?' · '+esc(t.projectAm):'')+'</div></div><div class="row-actions"><button class="mini" title="Move up" aria-label="Move up" data-action="ts-up" data-idx="'+i+'" '+(isFirst?'disabled style="opacity:.35;pointer-events:none"':'')+'>'+ic('up')+'</button><button class="mini" title="Move down" aria-label="Move down" data-action="ts-down" data-idx="'+i+'" '+(isLast?'disabled style="opacity:.35;pointer-events:none"':'')+'>'+ic('down')+'</button><button class="mini" title="Edit testimonial" data-action="ts-edit" data-id="'+esc(t.id)+'">'+ic('edit')+'</button><button class="mini danger" title="Delete testimonial" data-action="ts-del" data-id="'+esc(t.id)+'">'+ic('trash')+'</button></div></div>';
}).join('')||'<div class="empty">No testimonials added yet.</div>';
return '<div class="feed">'+rows+'</div><div style="margin-top:12px"><button class="btn primary sm" data-action="ts-new">'+ic('plus')+'Add Testimonial</button></div>';
}

PAGES['home/about-snippet']=()=>{
const cur=state.home.aboutSnippet;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,fields)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+fields.map(f=>hf(f,cur[f.k])).join('')+'</div></details>';
const ROUTE_OPTIONS=(typeof getRouteOptions==='function')?getRouteOptions():[
    {v:'home',l:'Home'},
    {v:'about',l:'About'},
    {v:'portfolio',l:'Portfolio'},
    {v:'services',l:'Services'},
    {v:'academy',l:'Academy'},
    {v:'shop',l:'Shop & Rental'}
];
const _sanitizeHeadingHtml=(typeof sanitizeHeadingHtml==='function')?sanitizeHeadingHtml:((raw)=>{
    const ALLOWED=new Set(['br','b','strong','i','em','u','small','mark','sub','sup']);
    return esc(raw).replace(/&lt;(\/?)([a-zA-Z][a-zA-Z0-9]*)(\/?)&gt;/g,(full,slash,tag,selfClose)=>{
        return ALLOWED.has(tag.toLowerCase())?'<'+slash+tag.toLowerCase()+selfClose+'>':full;
    });
});


const form='<form data-form="settings" data-path="home.aboutSnippet">'+
hf({k:'image',l:'Studio Image',t:'media'},cur.image)+
ha('Heading (HTML allowed)',[
    {k:'heading',l:'Heading (English)',t:'textarea',rows:2},
    {k:'headingAm',l:'Heading (Amharic / አማርኛ)',t:'textarea',rows:2}
])+
ha('Bio Paragraph',[
    {k:'bio',l:'Bio (English)',t:'textarea'},
    {k:'bioAm',l:'Bio (Amharic / አማርኛ)',t:'textarea'}
])+
ha('CTA Button',[
    {k:'ctaLabel',l:'Label (English)'},
    {k:'ctaLabelAm',l:'Label (Amharic / አማርኛ)'},
    {k:'ctaTarget',l:'Target (page to open)',t:'select',o:ROUTE_OPTIONS}
])+
'<input type="hidden" name="ctaTargetAm" value="">'+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Tilted Photo Hover Effect</span><label class="switch"><input type="checkbox" name="tiltEffect" '+(cur.tiltEffect?'checked':'')+'><span></span></label></label></div>'+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
return '<div class="grid g2" style="align-items:start">'+
card('Vision Snippet',form)+
card('Live Preview','<div style="border-radius:24px;padding:34px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10)"><div class="'+(state.home.aboutSnippet.tiltEffect?'about-snippet-preview-tilt':'')+'" style="border-radius:24px;overflow:hidden"><img src="'+esc(state.home.aboutSnippet.image)+'" style="width:100%;height:220px;object-fit:cover"></div><h3 class="fd" style="font-size:24px;font-weight:800;margin:22px 0 10px;color:#fff">'+_sanitizeHeadingHtml(state.home.aboutSnippet.heading)+'</h3><p style="color:#9ca3af;font-size:13px">'+esc(state.home.aboutSnippet.bio)+'</p><div style="margin-top:16px"><span class="btn primary">'+esc(state.home.aboutSnippet.ctaLabel)+' '+ic('chev')+'</span></div></div>')+
'</div>';
};
PAGES['home/navbar']=()=>{
const nav=state.navbar;
const hf=(f,v)=>'<div class="field"><label>'+f.l+'</label>'+fieldInput(f,v)+'</div>';
const ha=(t,fields)=>'<details class="hero-acc"><summary class="hero-acc-h"><span>'+esc(t)+'</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b">'+fields.map(f=>hf(f,nav[f.k])).join('')+'</div></details>';
const ROUTE_OPTIONS=(typeof getRouteOptions==='function')?getRouteOptions():[
    {v:'home',l:'Home'},
    {v:'about',l:'About'},
    {v:'portfolio',l:'Portfolio'},
    {v:'services',l:'Services'},
    {v:'academy',l:'Academy'},
    {v:'shop',l:'Shop & Rental'}
];
const navbarOptionsForm='<form data-form="settings" data-path="navbar">'+
'<div class="field"><label style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Top-corner Login Button</span><label class="switch"><input type="checkbox" name="loginToggle" '+(nav.loginToggle?'checked':'')+'><span></span></label></label></div>'+
ha('Book Now Button',[
    {k:'bookNowLabel',l:'Label (English)'},
    {k:'bookNowLabelAm',l:'Label (Amharic / አማርኛ)'},
    {k:'bookNowTarget',l:'Target (page to open)',t:'select',o:ROUTE_OPTIONS}
])+
'<button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></form>';
return '<div class="grid g2" style="align-items:start">'+
card('Navigation Menu Items',entityToolbar('navItems')+entityList('navItems'))+
card('Navbar Options',navbarOptionsForm+settingsForm('settings.navigation',[{k:'loginReg',l:'Login & Register Buttons (client)',t:'toggle'},{k:'mobileStyle',l:'Mobile Menu Style',t:'select',o:[{v:'drawer',l:'Glass drawer (current)'},{v:'fullscreen',l:'Fullscreen overlay'}]}]))+
'</div>';
};
