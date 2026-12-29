// js/events/click.js - Central click handler (data-action switch)
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { state, save } from '../core/state.js';
import { ENTITIES } from '../core/entities.js'; // <-- Fixes ENTITIES error
import {
    $, $$, esc, uid, getPath, setPath, sameId, toast, log, notify, dl, csv, 
    ic, parseYouTube, ytThumb, money, fdate, fdt, formatBookingTime, ago, expInfo, sanitizeHeadingHtml, 
    debounce, announcementStatus, needsAdminAttention, roleLabel, genStrong, meterUpdate
} from '../core/utils.js';
import { render, setSidebar } from '../core/router.js';
import { openModal, closeModal, openPicker, closePicker } from '../components/modal.js';
import { 
    syncProofSettings, syncFooterSettings, syncStudioSettings, syncFooterContactSettings, 
    syncAcademyForm, writeAboutStudio, loadNotifications 
} from '../core/sync.js';
import { loadFromBackend, backendDelete, syncPackageOrder } from '../core/sync.js';
import { badge, _ordBadge, fieldInput } from '../components/ui-builder.js';
import { entityFormHtml } from '../components/tables.js';
import { filterBookingsForReport } from '../features/reports.js';

// --- Feature Form Generators ---
import { valueCardFormHtml, milestoneFormHtml, teamFormHtml, gearFormHtml, faqFormHtml } from '../features/about-editor.js';
import { pcategoryFormHtml, projectFormHtml } from '../features/portfolio.js';
import { 
    courseFormHtml, courseCatFormHtml, lessonFormHtml, seStudentFormHtml, seRequestFormHtml, seAnnouncementFormHtml,
    openVideoForm, openPlayer, openDocForm, resolveDocUrl, vfDetectUpdate, refreshAnnouncementStatus 
} from '../features/academy.js';
import { coreServiceFormHtml, packageTypeFormHtml, packageFormHtml, eventTypeFormHtml, buildBookingPdf } from '../features/services.js';
import { productFormHtml, renderShopOrdersTable } from '../features/shop.js';
import { rentalItemFormHtml } from '../features/rental.js';
import { folderLabelFromKey } from '../features/media.js';
import { openChangePass, resetPassModal } from '../features/users.js';
import { SITE_THEMES, openCuratedWorkForm } from '../features/home-editor.js';
/* =============== EVENTS =============== */
document.addEventListener('click',async e=>{
if(e.target.classList&&e.target.classList.contains('picker-back')){closePicker();return;}
if(e.target.classList&&e.target.classList.contains('modal-back')){closeModal();return;}
const dd=$$('.dropdown.open');if(dd.length&&!e.target.closest('.top-right'))dd.forEach(d=>d.classList.remove('open'));
const a=e.target.closest('[data-action]');if(!a)return;
if(a.tagName==='A'&&a.getAttribute('href')==='#')e.preventDefault();
const act=a.dataset.action,id=a.dataset.id;
const rerender=()=>{save();render();};
switch(act){
case 'md-insert':{
  const kind = a.dataset.mdKind;
  const toolbar = a.closest('.md-toolbar');
  const targetId = toolbar?.dataset.mdTarget;
  const ta = targetId ? document.getElementById(targetId) : null;
  if (!ta) break;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const sel = ta.value.slice(start, end);

  let insertion = '';
  let cursorOffset = 0;
  if (kind === 'bold') {
    insertion = '**' + (sel || 'bold') + '**';
    cursorOffset = 2;
  } else if (kind === 'italic') {
    insertion = '*' + (sel || 'italic') + '*';
    cursorOffset = 1;
  } else if (kind === 'link') {
    insertion = '[' + (sel || 'link text') + '](https://)';
    cursorOffset = sel ? (sel.length + 3) : 1;
  } else if (kind === 'ul') {
    const before = ta.value.slice(0, start);
    const lineStart = before.lastIndexOf('\n') + 1;
    const prefix = (lineStart === start) ? '' : '\n';
    insertion = prefix + '- ' + (sel || '');
    cursorOffset = prefix.length + 2;
  } else if (kind === 'ol') {
    const before = ta.value.slice(0, start);
    const lineStart = before.lastIndexOf('\n') + 1;
    const prefix = (lineStart === start) ? '' : '\n';
    insertion = prefix + '1. ' + (sel || '');
    cursorOffset = prefix.length + 3;
  } else {
    break;
  }

  ta.value = ta.value.slice(0, start) + insertion + ta.value.slice(end);
  const cursor = start + cursorOffset + (sel ? sel.length : 0);
  ta.focus();
  ta.setSelectionRange(start + cursorOffset, start + cursorOffset + (sel ? sel.length : 0));
  break;
}
case 'nav-group':{
const mod=a.dataset.mod;
const group=a.closest('.nav-group');
if(!group)break;
window.__navOpen=window.__navOpen||{};
const currentlyOpen=group.classList.contains('open');
window.__navOpen[mod]=!currentlyOpen;
render();
if(window.innerWidth<=980)setSidebar(true);
break;}
case 'toggle-hero-labels':{
const btn=a;
const field=btn.closest('.field');
const panel=field ? field.querySelector('[data-panel="hero-labels"]') : document.querySelector('[data-panel="hero-labels"]');
if(!panel){break;}
const isOpen = panel.style.display !== 'none';
panel.style.display = isOpen ? 'none' : 'grid';
btn.setAttribute('aria-expanded', String(!isOpen));
const label=btn.querySelector('span');
if(label)label.textContent = isOpen ? 'Show' : 'Hide';
const icon=btn.querySelector('i');
if(icon){icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';}
btn.dataset.open = String(!isOpen);
break;}
case 'mob-side':setSidebar(!($('#sidebar')&&$('#sidebar').classList.contains('mob')));break;
case 'side-close':setSidebar(false);break;
case 'logout':
    if (window.API && window.API.logout) window.API.logout();
    state.auth=null;
    save();
    location.hash='';
    render();
    break;
case 'dd-notif':{
    const box = $('#ddNotif');
    const willOpen = !box.classList.contains('open');
    box.classList.toggle('open');
    if (willOpen) {
        await loadNotifications();
        render();
        const refreshedBox = $('#ddNotif');
        if (refreshedBox) refreshedBox.classList.add('open');
    }
    break;
}
case 'toggle-pw':{const p=$('#pwInp');if(p){p.type=p.type==='password'?'text':'password';$('#pwIcon').className='ph '+(p.type==='password'?'ph-eye-slash':'ph-eye');}break;}
case 'signup':toast('Admin accounts are created by the Super Admin','warn');break;
case 'self-pass':openChangePass(false);break;
case 'user-pass':{const u=state.users.find(x=>x.id===id);if(u)resetPassModal(u);break;}
case 'user-disable':{
    if(!confirm('Disable this admin? They will not be able to log in.')) break;
    window.API.users.update(id, { status: 'disabled' })
        .then(() => {
            const u = state.users.find(x => sameId(x.id, id));
            if (u) u.status = 'disabled';
            save(); render();
            toast('Admin disabled', 'warn');
        })
        .catch(e => toast(e.message || 'Disable failed', 'err'));
    break;
}
case 'user-enable':{
    window.API.users.update(id, { status: 'active' })
        .then(() => {
            const u = state.users.find(x => sameId(x.id, id));
            if (u) u.status = 'active';
            save(); render();
            toast('Admin enabled');
        })
        .catch(e => toast(e.message || 'Enable failed', 'err'));
    break;
}
case 'peek':{const inp=document.getElementById(a.dataset.target);if(inp)inp.type=inp.type==='password'?'text':'password';break;}
case 'gen-pass':{const inp=document.getElementById(a.dataset.target);if(inp){inp.value=genStrong();inp.type='text';meterUpdate('#'+inp.id);toast('Strong password generated');}break;}
case 'modal-close':e.preventDefault();e.stopPropagation();closeModal();break;
case 'modal-save':{e.preventDefault();e.stopPropagation();const form=a.closest('form[data-form]');if(form)form.requestSubmit();break;}
case 'picker-close':state.mediaImagesOnly=false;closePicker();break;
case 'pick-media':state.mediaTarget=a.dataset.target;state.galleryTarget=null;openPicker();break;
case 'media-select':{
const url=a.dataset.url;
if(state.mediaTarget&&state.mediaTarget.indexOf('curated-work:')===0){
const [,workIndex,imageIndex]=state.mediaTarget.split(':').map(Number);
const work=state.home.curated.customWorks[workIndex];
if(work){work.images=Array.isArray(work.images)?work.images:[];work.images[imageIndex]=url;work.images=work.images.filter(Boolean);log('updated curated work image','home');save();toast('Work image updated');}
state.mediaTarget=null;state.mediaImagesOnly=false;closePicker();rerender();syncProofSettings('Curated work saved to client');break;
}
if(state.mediaTarget&&state.mediaTarget.indexOf('curated:')===0){
const idx=+state.mediaTarget.split(':')[1];
const pid=state.home.curated.projectIds[idx];
if(pid){state.home.curated.overrides[pid]=url;log('replaced curated highlight image','home');toast('Highlight image replaced');}
state.mediaTarget=null;state.mediaImagesOnly=false;closePicker();rerender();syncProofSettings('Curated work saved to client');break;
}
if(state.mediaTarget){
const inp=document.getElementById(state.mediaTarget);
if(inp){inp.value=url;const wrap=inp.closest('.media-input');const prev=wrap?wrap.querySelector('.media-prev'):null;if(prev){prev.src=url;prev.style.display='';}}
 if(state.mediaTarget==='mi_image_url'){
   const mediaId=document.getElementById('hero-slide-media-id');
   if(mediaId) mediaId.value=a.dataset.mediaId||'';
 }
state.mediaTarget=null;state.mediaImagesOnly=false;closePicker();toast('Image inserted');
}else if(state.galleryTarget){
 const targetPath=state.galleryTarget;getPath(state,targetPath).push(url);log('added media to gallery','media');
 if(targetPath==='contact.studio.photos')syncStudioSettings();
 if(targetPath==='about.studio.photos'){ writeAboutStudio(); }
 state.galleryTarget=null;closePicker();rerender();
}
break;
}
case 'gallery-add':state.galleryTarget=a.dataset.path;state.mediaTarget=null;openPicker();break;
case 'gallery-up':case 'gallery-down':{
    const arr=getPath(state,a.dataset.path);
    if(!arr)break;
    const i=+a.dataset.idx;
    const j=act==='gallery-up'?i-1:i+1;
    if(j<0||j>=arr.length)break;
    [arr[i],arr[j]]=[arr[j],arr[i]];
    if(a.dataset.path==='about.studio.photos'){ writeAboutStudio(); }
    if(a.dataset.path==='contact.studio.photos')syncStudioSettings();
    rerender();
    break;
}
case 'gallery-del':{const arr=getPath(state,a.dataset.path);if(arr){arr.splice(+a.dataset.idx,1);if(a.dataset.path==='about.studio.photos'){ writeAboutStudio(); }if(a.dataset.path==='contact.studio.photos')syncStudioSettings();rerender();}break;}
case 'curated-img':state.mediaTarget='curated:'+(+a.dataset.idx);state.galleryTarget=null;openPicker();break;
case 'curated-work-img':state.mediaTarget='curated-work:'+a.dataset.work+':'+a.dataset.image;state.galleryTarget=null;openPicker();break;
case 'curated-img-reset':{const pid=state.home.curated.projectIds[+a.dataset.idx];if(pid){delete state.home.curated.overrides[pid];log('reset curated highlight image to project cover','home');toast('Image reset to project cover');rerender();syncProofSettings('Curated work saved to client');}break;}
case 'auth-preview':{
const T=state.academy.auth.template,M=state.academy.auth.magic;
const body=esc(T.content).replace(/{name}/g,'Miki Alemu').replace(/{expiry}/g,String(M.expiry));
const exp=esc(T.expiryMsg).replace(/{expiry}/g,String(M.expiry));
openModal('<div class="modal-h"><h3>Email / Magic Link Preview</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><div style="background:#04070f;border-radius:16px;padding:24px"><div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10);border-radius:14px;max-width:480px;margin:0 auto;padding:28px"><div class="micro" style="color:#6b7280">From: '+esc(T.sender)+' &lt;no-reply@oritproduction.com&gt;</div><div style="font-weight:800;font-size:16px;margin:10px 0 8px;color:#fff">'+esc(T.subject)+'</div><div style="white-space:pre-line;font-size:13px;color:#9ca3af">'+body+'</div><div style="margin:18px 0"><span class="btn primary">'+esc(T.button)+'</span></div><div style="font-size:11px;color:#6b7280">'+exp+'</div></div></div></div>');
break;
}
case 'auth-test':{const em=state.auth?state.auth.email:'admin@oritproduction.com';state.academy.authLogs.unshift({id:uid(),user:em,method:'Test Email',ok:true,at:new Date().toISOString()});log('sent test authentication email','auth');toast('Test email sent to '+em);render();break;}
case 'site-theme-apply':{
    const theme=SITE_THEMES.find(item=>item.id===a.dataset.theme);
    if(!theme){toast('Theme could not be found','err');break;}
    state.settings.brand=Object.assign({},state.settings.brand,{theme:theme.id});
    save();
    render();
    if(window.API?.siteSettings?.updateBrand){
        window.API.siteSettings.updateBrand({
            siteName:state.settings.brand.siteName||'',
            tagline:state.settings.brand.tagline||'',
            theme:theme.id
        }).then(result=>{
            if(result?.data?.brand)Object.assign(state.settings.brand,result.data.brand);
            save();
            toast(theme.name+' applied to the client website');
        }).catch(error=>{
            console.warn('[site theme] sync failed:',error.message);
            toast('Theme saved on this device, but could not sync to the website: '+error.message,'err');
        });
    }else{
        toast('Theme saved on this device. Server sync is unavailable.','warn');
    }
    break;
}
case 'entity-new':{const ek=a.dataset.entity;if(ek==='seLessons')state.academy.pendingCourseId=a.dataset.course||null;const body=ek==='valueCards'?valueCardFormHtml(null):ek==='milestones'?milestoneFormHtml(null):ek==='team'?teamFormHtml(null):ek==='gear'?gearFormHtml(null):ek==='pcategories'?pcategoryFormHtml(null):ek==='projects'?projectFormHtml(null):ek==='eventTypes'?eventTypeFormHtml(null):ek==='coreServices'?coreServiceFormHtml(null):ek==='packageTypes'?packageTypeFormHtml(null):ek==='packages'?packageFormHtml(null):ek==='faqs'?faqFormHtml(null):ek==='courseCats'?courseCatFormHtml(null):ek==='courses'?courseFormHtml(null):ek==='seLessons'?lessonFormHtml(null):ek==='seStudents'?seStudentFormHtml(null):ek==='seRequests'?seRequestFormHtml(null):ek==='seAnnouncements'?seAnnouncementFormHtml(null):ek==='products'?productFormHtml(null):ek==='rentalItems'?rentalItemFormHtml(null):entityFormHtml(ek,null);openModal('<div class="modal-h"><h3>Add '+esc(ENTITIES[ek].singular)+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b">'+body+'</div>',true);if(ek==='seAnnouncements')setTimeout(refreshAnnouncementStatus,30);break;}
case 'entity-edit':{const ek=a.dataset.entity;const cfg=ENTITIES[ek];const it=getPath(state,cfg.path).find(x=>sameId(x.id,id));if(!it){toast('Item could not be found','warn');break;}const body=ek==='valueCards'?valueCardFormHtml(it):ek==='milestones'?milestoneFormHtml(it):ek==='team'?teamFormHtml(it):ek==='gear'?gearFormHtml(it):ek==='pcategories'?pcategoryFormHtml(it):ek==='projects'?projectFormHtml(it):ek==='eventTypes'?eventTypeFormHtml(it):ek==='coreServices'?coreServiceFormHtml(it):ek==='packageTypes'?packageTypeFormHtml(it):ek==='packages'?packageFormHtml(it):ek==='faqs'?faqFormHtml(it):ek==='courseCats'?courseCatFormHtml(it):ek==='courses'?courseFormHtml(it):ek==='seLessons'?lessonFormHtml(it):ek==='seStudents'?seStudentFormHtml(it):ek==='seRequests'?seRequestFormHtml(it):ek==='seAnnouncements'?seAnnouncementFormHtml(it):ek==='products'?productFormHtml(it):ek==='rentalItems'?rentalItemFormHtml(it):entityFormHtml(ek,it);openModal('<div class="modal-h"><h3>Edit '+esc(cfg.singular)+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b">'+body+'</div>',true);if(ek==='seAnnouncements')setTimeout(refreshAnnouncementStatus,30);break;}
case 'entity-del':{
      if(a.dataset.entity === 'adminUsers' && window.API && window.API.users){
        if(!confirm('Delete this admin permanently?')) break;
        window.API.users.remove(id)
            .then(() => {
                state.users = state.users.filter(x => !sameId(x.id, id));
                save(); render();
                toast('Admin deleted', 'warn');
            })
            .catch(e => { toast(e.message || 'Delete failed', 'err'); });
        break;
    }
    if(a.dataset.entity==='pcategories'){
        const _cat=(state.portfolio.categories||[]).find(x=>sameId(x.id,id));
        if(_cat){
            const _refs=(state.portfolio.projects||[]).filter(p=>sameId(p.cat,_cat.id));
            if(_refs.length){
                const _others=(state.portfolio.categories||[]).filter(c=>!sameId(c.id,_cat.id));
                if(!_others.length){
                    toast('This is the only category. Add another category first, or move the projects to another category.','warn');
                    break;
                }
                const _opts=_others.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name||'(unnamed)')+'</option>').join('');
                openModal(
                    '<div class="modal-h"><h3>Reassign Projects</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div>'+
                    '<div class="modal-b">'+
                        '<div class="note warnnote"><b>'+esc(_cat.name)+'</b> has '+_refs.length+' project(s) assigned. Choose a replacement category before deleting this one.</div>'+
                        '<div class="field"><label>Replacement Category</label><select class="inp" id="reassignCategory">'+_opts+'</select></div>'+
                        '<div class="modal-f" style="margin:14px -24px -24px">'+
                            '<button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button>'+
                            '<button type="button" class="btn danger" data-action="cat-reassign-del" data-id="'+esc(_cat.id)+'">'+ic('check')+'Reassign & Delete</button>'+
                        '</div>'+
                    '</div>'
                );
                break;
            }
        }
    }
    let warnMsg='';
    if(a.dataset.entity==='projects'){
        const _pj=(state.portfolio.projects||[]).find(x=>sameId(x.id,id));
        if(_pj){
            const _inIds=(state.home.curated.projectIds||[]).some(x=>String(x)===String(id));
            const _inWorks=(state.home.curated.customWorks||[]).some(w=>String(w.id)===String(id));
            if(_inIds||_inWorks){
                warnMsg+='\n\nThis project is used in Home Editor → Curated Work. Deleting it will leave a placeholder in that section until you re-save Curated Work.';
            }
        }
    }
    if(a.dataset.entity==='team'){
        const target=(state.about.team||[]).find(x=>sameId(x.id,id));
        if(target){
            const refs=(state.academy.courses||[]).filter(c=>sameId(c.instructor,target.id));
            if(refs.length){
                const names=refs.map(c=>c.name).filter(Boolean).slice(0,3).join(', ');
                const more=refs.length>3?' and '+(refs.length-3)+' more':'';
                warnMsg='\n\nThis team member is assigned as instructor to '+refs.length+' course(s): '+names+more+'.\nContinuing will clear the instructor field on those courses.';
            }
        }
    }
        if(a.dataset.entity==='team'){
        const _tm=(state.about.team||[]).find(x=>sameId(x.id,id));
        if(_tm){
            const _refs=(state.academy.courses||[]).filter(c=>sameId(c.instructor,_tm.id));
            if(_refs.length){
                const _others=(state.about.team||[]).filter(m=>!sameId(m.id,_tm.id));
                if(!_others.length){
                    toast('This is the last team member. Add another team member first, or remove the courses that use them.','warn');
                    break;
                }
                const _opts=_others.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name||'(unnamed)')+'</option>').join('');
                const _names=_refs.slice(0,5).map(c=>esc(c.name||'Untitled')).join(', ');
                const _more=_refs.length>5?' and '+(_refs.length-5)+' more':'';
                openModal(
                    '<div class="modal-h"><h3>Reassign Instructor</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div>'+
                    '<div class="modal-b">'+
                        '<div class="note warnnote"><b>'+esc(_tm.name)+'</b> is assigned as instructor on '+_refs.length+' course(s): <i>'+_names+_more+'</i>.<br><br>Choose a replacement instructor before deleting this team member. The replacement will be applied to all those courses.</div>'+
                        '<div class="field"><label>Replacement Instructor</label>'+
                            '<select class="inp" id="reassignInstructor">'+_opts+'</select>'+
                        '</div>'+
                        '<div class="modal-f" style="margin:14px -24px -24px">'+
                            '<button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button>'+
                            '<button type="button" class="btn danger" data-action="team-reassign-del" data-id="'+esc(_tm.id)+'">'+ic('check')+'Reassign & Delete</button>'+
                        '</div>'+
                    '</div>'
                );
                break;
            }
        }
    }
    if(a.dataset.entity==='eventTypes'){
    const _evt=(state.services.eventTypes||[]).find(x=>sameId(x.id,id));
    if(_evt){
        const _refs=(state.bookings||[]).filter(b=>b.event===_evt.name);
        if(_refs.length && !confirm('"'+_evt.name+'" is used by '+_refs.length+' existing booking(s).\n\nExisting bookings keep showing this name, but new bookings won\'t see it in the dropdown.\n\nDelete anyway?'))break;
    }
}
    if(a.dataset.entity==='packageTypes'){
    const _pt=(state.services.packageTypes||[]).find(x=>sameId(x.id,id));
    if(_pt){
        const _refs=(state.services.packages||[]).filter(p=>sameId(p.type,_pt.id));
        if(_refs.length && !confirm('"'+_pt.name+'" is assigned to '+_refs.length+' package(s).\n\nThose packages will lose their type label.\n\nDelete anyway?'))break;
    }
}
    if(!confirm('Delete this '+ENTITIES[a.dataset.entity].singular.toLowerCase()+'?'))break;
    const cfg=ENTITIES[a.dataset.entity];
    const arr=getPath(state,cfg.path);
    const i=arr.findIndex(x=>sameId(x.id,id));
    if(i>-1){
        const removed = arr[i];
        if(a.dataset.entity==='rentalItems'&&window.API?.siteSettings?.updateRentalItems){
            arr.splice(i,1);
            window.API.siteSettings.updateRentalItems(arr).catch(e=>console.warn('[rentalItems] delete sync failed:',e.message));
            save();rerender();break;
        }
        if(a.dataset.entity==='products'&&window.API?.siteSettings?.updateShopProducts){
            arr.splice(i,1);
            window.API.siteSettings.updateShopProducts(arr).catch(e=>console.warn('[products] delete sync failed:',e.message));
            save();rerender();break;
        }
        if(a.dataset.entity==='eventTypes'&&window.API?.siteSettings?.updateEventTypes){
            arr.splice(i,1);
            window.API.siteSettings.updateEventTypes(arr).catch(e=>console.warn('[eventTypes] delete sync failed:',e.message));
            save();rerender();break;
        }
        if(a.dataset.entity==='faqs'&&window.API?.siteSettings?.updateFaqs){
            arr.splice(i,1);
            window.API.siteSettings.updateFaqs(arr).catch(e=>console.warn('[faqs] delete sync failed:',e.message));
            save();rerender();break;
        }      
        if(a.dataset.entity==='valueCards'&&window.API?.siteSettings?.updateAboutStory){
            arr.splice(i,1);
            window.API.siteSettings.updateAboutStory({ valueCards: arr }).catch(e=>console.warn('[valueCards] delete sync failed:',e.message));
            save();rerender();break;
        }
        if(a.dataset.entity==='team'&&window.API?.siteSettings?.updateAboutStory){
            (state.academy.courses||[]).forEach(c=>{ if(sameId(c.instructor,removed.id)) c.instructor=''; });
            arr.splice(i,1);
            window.API.siteSettings.updateAboutStory({ team: arr }).catch(e=>console.warn('[team] delete sync failed:',e.message));
            save();rerender();break;
        }
        if(a.dataset.entity==='gear'){
          arr.splice(i,1);
          writeAboutStudio();
          save();rerender();break;
      }
        if(a.dataset.entity==='projects'&&window.API?.siteSettings?.updatePortfolioProjects){
            arr.splice(i,1);
            window.API.siteSettings.updatePortfolioProjects(arr).catch(e=>console.warn('[projects] delete sync failed:',e.message));
            save();rerender();break;
        }
        if(a.dataset.entity==='pcategories'&&window.API?.siteSettings?.updatePortfolioCategories){
            arr.splice(i,1);
            window.API.siteSettings.updatePortfolioCategories(arr).catch(e=>console.warn('[pcategories] delete sync failed:',e.message));
            save();rerender();break;
        }
        if(a.dataset.entity==='navItems'){
            arr.splice(i,1);
            log('deleted '+cfg.singular.toLowerCase(),a.dataset.entity);
            save();rerender();syncProofSettings('Navigation saved to client');break;
        }
        if(a.dataset.entity==='footerLinks'||a.dataset.entity==='legalLinks'){
            arr.splice(i,1);
            log('deleted '+cfg.singular.toLowerCase(),a.dataset.entity);
            save();rerender();syncFooterSettings('Footer links saved to client');break;
        }
        backendDelete(a.dataset.entity, removed);
        // Push announcement delete to backend
        if (a.dataset.entity === 'seAnnouncements' && window.API && removed._backendId) {
            window.API.announcements.remove(removed._backendId)
                .then(()=>console.log('[announcement] ✅ Deleted from backend'))
                .catch(e=>console.warn('[announcement] ⚠️ Delete failed:', e.message));
        }
        arr.splice(i,1);
        log('deleted '+cfg.singular.toLowerCase(),a.dataset.entity);
        toast('Deleted','warn');
        rerender();
    }
    break;
}
case 'entity-toggle':{
    const cfg=ENTITIES[a.dataset.entity];
    const it=getPath(state,cfg.path).find(x=>sameId(x.id,id));
    if(!it){toast('Item could not be found','warn');break;}
        if(cfg.tog.k==='status'){
        it.status = it.status===cfg.tog.on ? cfg.tog.off : cfg.tog.on;
    } else {
        const current = it[cfg.tog.k] !== false;
        it[cfg.tog.k] = !current;
    }

        // Lessons: sync publish toggle to backend
    if(a.dataset.entity==='seLessons' && window.API && window.API.courseResources){
        if(it._backendId){
            window.API.courseResources.update(it._backendId, { is_published: it.status === 'published' })
                .then(()=>console.log('[lesson] ✅ Toggle synced:', it.status))
                .catch(e=>console.warn('[lesson] ⚠️ Toggle failed:', e.message));
        } else {
            console.warn('[lesson] ⚠️ Toggle failed — missing _backendId');
        }
    }

        // Announcements: sync toggle to backend
    if(a.dataset.entity==='seAnnouncements' && window.API){
        if(it._backendId){
            window.API.announcements.update(it._backendId, { is_published: it.published })
                .then(()=>console.log('[announcement] ✅ Toggle synced:', it.published?'published':'draft'))
                .catch(e=>console.warn('[announcement] ⚠️ Toggle failed:', e.message));
        } else {
            console.warn('[announcement] ⚠️ Toggle failed — missing _backendId');
        }
    }

        // Packages: sync visible toggle (visible ↔ is_active)
    if(a.dataset.entity==='packages' && window.API && window.API.packages){
        if(it._backendId){
            window.API.packages.update(it._backendId, { is_active: it.visible !== false })
                .then(()=>console.log('[package] ✅ Visible toggled:', it.visible))
                .catch(e=>console.warn('[package] ⚠️ Toggle failed:', e.message));
        } else {
            console.warn('[package] ⚠️ Toggle failed — missing _backendId');
        }
    }

    
    // Portfolio projects: sync status toggle (published/draft)
    if(a.dataset.entity==='projects' && window.API && window.API.portfolio){
        if(it._backendId){
            window.API.portfolio.update(it._backendId, { is_published: it.status === 'published' })
                .then(()=>console.log('[project] ✅ Status toggled:', it.status))
                .catch(e=>console.warn('[project] ⚠️ Toggle failed:', e.message));
        }
    }

    // Portfolio categories: sync visible toggle
    if(a.dataset.entity==='pcategories' && window.API){
        // pcategories don't have a backend table — only saved in localStorage for now
    }

    // Rental items: sync visible toggle
    if(a.dataset.entity==='rentalItems' && window.API){
        // rentalItems aren't backend-synced yet
    }

    // Products: sync visible toggle
    if(a.dataset.entity==='products' && window.API){
        // products aren't backend-synced yet
    }

    if(a.dataset.entity==='rentalItems' && window.API?.siteSettings?.updateRentalItems){
        window.API.siteSettings.updateRentalItems(state.rental.inventory).catch(e=>console.warn('[rentalItems] toggle sync failed:',e.message));
    }

    if(a.dataset.entity==='products' && window.API?.siteSettings?.updateShopProducts){
        window.API.siteSettings.updateShopProducts(state.shop.products).catch(e=>console.warn('[products] toggle sync failed:',e.message));
    }

    if(a.dataset.entity==='projects' && window.API?.siteSettings?.updatePortfolioProjects){
        window.API.siteSettings.updatePortfolioProjects(state.portfolio.projects).catch(e=>console.warn('[projects] toggle sync failed:',e.message));
    }

    if(a.dataset.entity==='pcategories' && window.API?.siteSettings?.updatePortfolioCategories){
        window.API.siteSettings.updatePortfolioCategories(state.portfolio.categories).catch(e=>console.warn('[pcategories] toggle sync failed:',e.message));
    }

    if(a.dataset.entity==='faqs' && window.API?.siteSettings?.updateFaqs){
        window.API.siteSettings.updateFaqs(state.services.faqs).catch(e=>console.warn('[faqs] toggle sync failed:',e.message));
    } 

    log('toggled '+cfg.singular.toLowerCase(),'content');
    rerender();
    break;
}

case 'video-new':state.academy.pendingCourseId=a.dataset.course||null;openVideoForm(null);break;
case 'video-edit':{const v=state.studentEnv.videos.find(x=>sameId(x.id,id));if(v)openVideoForm(v);break;}
case 'video-pub':{
    const v=state.studentEnv.videos.find(x=>sameId(x.id,id));
    if(!v){toast('Video not found','warn');break;}
    v.status = v.status==='published' ? 'draft' : 'published';

    // Sync to backend
    if(v._backendId && window.API && window.API.courseResources){
        window.API.courseResources.update(v._backendId, { is_published: v.status === 'published' })
            .then(()=>console.log('[video] ✅ Publish toggled:', v.status))
            .catch(e=>console.warn('[video] ⚠️ Toggle failed:', e.message));
    }

    log('toggled video '+v.title,'academy');
    rerender();
    break;
}
case 'video-del':{
    if(!confirm('Delete this video?'))break;
    const v=state.studentEnv.videos.find(x=>sameId(x.id,id));
    if(v && v._backendId && window.API){
        window.API.courseResources.remove(v._backendId)
            .then(()=>console.log('[video] ✅ Deleted from backend'))
            .catch(e=>console.warn('[video] ⚠️ Delete failed:', e.message));
    }
    state.studentEnv.videos=state.studentEnv.videos.filter(x=>!sameId(x.id,id));
    log('deleted video','academy');
    toast('Video deleted','warn');
    rerender();
    break;
}
case 'video-play':{const v=state.studentEnv.videos.find(x=>sameId(x.id,id));if(v)openPlayer(v);break;}

case 'doc-open':{
const d=state.studentEnv.documents.find(x=>sameId(x.id,id));
if(!d||!d.fileUrl){toast('No file attached to this document','warn');break;}
if(!d.downloadable){toast('Downloads are disabled for this document','warn');break;}
d.downloads=(d.downloads||0)+1;save();
if(d.source==='link'){window.open(d.fileUrl,'_blank','noopener');toast('Opening file in a new tab…');render();break;}
const url=resolveDocUrl(d);
if(!url){toast('Could not read the stored file (re-upload it)','err');break;}
const fn=esc(d.fileName||d.title||'document');
const isImg=/\.(png|jpe?g|webp|gif)(\?|$)/i.test(d.fileName||'')||String(d.fileUrl).indexOf('data:image')===0;
const isPdf=/\.pdf(\?|$)/i.test(d.fileName||'')||String(d.fileUrl).indexOf('data:application/pdf')===0;
openModal('<div class="modal-h"><h3>'+esc(d.title)+'</h3><div class="card-actions"><a class="btn sm primary" href="'+url+'" download="'+fn+'" target="_blank" rel="noopener">'+ic('download')+'Download</a><a class="btn sm" href="'+url+'" target="_blank" rel="noopener">'+ic('external')+'New Tab</a><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b">'+
(isImg?'<img src="'+url+'" style="border-radius:14px;max-height:60vh;width:100%;object-fit:contain;background:#0A1220">':
(isPdf?'<iframe class="doc-preview" src="'+url+'"></iframe>':
'<div class="empty"><div class="big">Preview not available</div>Use Download to get the file.</div>'))+
'<div class="kv" style="margin-top:14px"><dt>File</dt><dd>'+esc(d.fileName||d.file||'')+'</dd><dt>Course / Lesson</dt><dd>'+esc((state.academy.courses.find(c=>c.id===d.course)||{}).name||'·')+' / '+esc((state.studentEnv.lessons.find(l=>l.id===d.lesson)||{}).title||'·')+'</dd><dt>Downloads</dt><dd>'+esc(d.downloads||0)+'</dd></div></div>',true);
render();
break;
}
case 'doc-new':state.academy.pendingCourseId=a.dataset.course||null;openDocForm(null);break;
case 'doc-browse':{const fi=$('#docFile');if(fi)fi.click();break;}
case 'doc-edit':{const d=state.studentEnv.documents.find(x=>sameId(x.id,id));if(d)openDocForm(d);break;}
case 'doc-del':{
    if(!confirm('Delete this document?'))break;
    const d = state.studentEnv.documents.find(x => sameId(x.id, id));
    if(d && d._backendId && window.API){
        window.API.courseResources.remove(d._backendId)
            .then(()=>console.log('[document] ✅ Deleted from backend'))
            .catch(e=>console.warn('[document] ⚠️ Delete failed:', e.message));
    }
    state.studentEnv.documents = state.studentEnv.documents.filter(x => !sameId(x.id, id));
    log('deleted document','academy');
    toast('Document deleted','warn');
    rerender();
    break;
}
case 'stu-detail':{const s2=state.studentEnv.students.find(x=>x.id===id);if(s2){const ei=expInfo(s2);openModal('<div class="modal-h"><h3>Student Details: '+esc(s2.name)+'</h3><div class="card-actions">'+badge(s2.status)+'<button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><dl class="kv"><dt>Student Name</dt><dd><b>'+esc(s2.name)+'</b></dd><dt>ID</dt><dd>'+esc(s2.sid||'·')+'</dd><dt>Phone Number</dt><dd>'+esc(s2.phone||'·')+'</dd><dt>Email</dt><dd>'+esc(s2.email||'·')+'</dd><dt>Enrolled Courses</dt><dd>'+esc(s2.courses||'·')+'</dd><dt>Status</dt><dd>'+badge(s2.status)+'</dd><dt>Expiring Time</dt><dd>'+ei.html+' <span style="color:var(--mut2);font-size:11px">'+(s2.expires?('· '+fdate(s2.expires)):'· no limit set')+'</span></dd></dl><div class="toolbar" style="margin-top:16px">'+(s2.status==='Active'?'<button class="btn sm danger" data-action="stu-status" data-id="'+s2.id+'" data-status="Blocked">'+ic('x')+'Block</button><button class="btn sm" data-action="stu-status" data-id="'+s2.id+'" data-status="Expired">'+ic('clock')+'Mark Expired</button>':'<button class="btn sm primary" data-action="stu-status" data-id="'+s2.id+'" data-status="Active">'+ic('up')+'Restore + Extend 90d</button>')+'<button class="btn sm" data-action="entity-edit" data-entity="seStudents" data-id="'+s2.id+'">'+ic('edit')+'Edit / Extend Time</button></div></div>');}break;}
case 'stu-status':{
    const s2 = state.studentEnv.students.find(x => sameId(x.id, id));
    if(!s2){ toast('Student not found','warn'); break; }
    const newStatus = a.dataset.status;

    // Update locally for instant feedback
    s2.status = newStatus;
    if(newStatus === 'Expired'){
        s2.expires = new Date(Date.now() - 864e5).toISOString().slice(0,10);
    }
    if(newStatus === 'Active'){
        const ei = expInfo(s2);
        if(ei.days != null && ei.days < 0){
            s2.expires = new Date(Date.now() + 90*864e5).toISOString().slice(0,10);
        }
    }

    // Map UI label → DB status
    const dbStatus = newStatus === 'Active' ? 'approved' : newStatus.toLowerCase();

    // Push to backend
    if(s2._backendId && window.API && window.API.students){
        window.API.students.updateStatus(s2._backendId, dbStatus)
            .then(() => console.log('[student] ✅ Status synced:', dbStatus))
            .catch(e => console.warn('[student] ⚠️ Status failed:', e.message));
    }

    log('student ' + s2.name + ' → ' + newStatus, 'academy');
    toast('Student ' + newStatus);
    rerender();
    break;
}
case 'stu-del':{
    if(!confirm('Remove this student permanently?')) break;
    const s2 = state.studentEnv.students.find(x => sameId(x.id, id));

    if(s2 && s2._backendId && window.API && window.API.students){
        window.API.students.remove(s2._backendId)
            .then(() => console.log('[student] ✅ Deleted from backend'))
            .catch(e => console.warn('[student] ⚠️ Delete failed:', e.message));
    }

    state.studentEnv.students = state.studentEnv.students.filter(x => !sameId(x.id, id));
    log('removed student', 'academy');
    toast('Student removed', 'warn');
    rerender();
    break;
}
case 'doc-dl':{const d=state.studentEnv.documents.find(x=>x.id===id);if(d){d.downloadable=!d.downloadable;log('toggled download for '+d.title,'academy');rerender();}break;}
case 'doc-pub':{
    const d = state.studentEnv.documents.find(x => sameId(x.id, id));
    if(!d){ toast('Document not found','warn'); break; }
    d.status = d.status === 'published' ? 'draft' : 'published';

    if(d._backendId && window.API && window.API.courseResources){
        window.API.courseResources.update(d._backendId, { is_published: d.status === 'published' })
            .then(()=>console.log('[document] ✅ Publish toggled:', d.status))
            .catch(e=>console.warn('[document] ⚠️ Toggle failed:', e.message));
    }

    log('toggled document '+d.title+' → '+d.status,'academy');
    toast('Document '+d.status);
    rerender();
    break;
}
case 'er-filter':e.preventDefault();window.__erf={status:a.dataset.status};render();break;
case 'er-status':{
    const rq=state.studentEnv.enrollmentRequests.find(x=>sameId(x.id,id));
    if(!rq){toast('Request could not be found','warn');break;}
    {
        rq.status=a.dataset.status;
        // Push to backend
        if(window.API && rq._backendId){
            window.API.enrollmentRequests.updateStatus(rq._backendId, a.dataset.status)
                .then(()=>console.log('[enrollment] ✅ Status synced to backend:', a.dataset.status))
                .catch(e=>console.warn('[enrollment] ⚠️ Backend update failed:', e.message));
        }
        // Inside case 'er-status': (approx line 770)
        if(a.dataset.status==='approved'){
    const exists=state.studentEnv.students.find(s=>s.email===rq.email||s.sid===rq.sid);
    if(!exists){
        // rq.course is a comma-joined list of course NAMES — convert back to IDs
        const courseIds = String(rq.course || '')
            .split(',')
            .map(n => n.trim())
            .filter(Boolean)
            .map(name => {
                const c = state.academy.courses.find(cc => cc.name === name);
                return c ? c.id : null;
            })
            .filter(Boolean);

        // Respect the "Days Per Course" admin setting (default 30)
        const daysPerCourse = Number(state.settings?.academy?.access?.daysPerCourse) || 30;
        const courseCount = Math.max(1, courseIds.length);
        const expiresDate = new Date(Date.now() + courseCount * daysPerCourse * 864e5)
            .toISOString()
            .slice(0, 10);

        state.studentEnv.students.push({
            id: uid(),
            _backendId: rq._backendId || rq.id,
            name: rq.student,
            sid: rq.sid || ('OP-' + String(state.studentEnv.students.length + 1).padStart(3, '0')),
            email: rq.email,
            phone: rq.phone,
            status: 'Active',
            courses: courseIds.join(', '),
            mode: rq.mode || 'classroom',
            expires: expiresDate
        });
    }
    notify('academy','Enrollment approved: '+rq.student+' added to students');
}
        log('enrollment '+rq.sid+' '+rq.status,'academy');
        toast('Request '+rq.status);
        closeModal();
        rerender();
    }
    break;
}
case 'er-detail':{const rq=state.studentEnv.enrollmentRequests.find(x=>sameId(x.id,id));if(!rq){toast('Request could not be found','warn');break;}const thread=Array.isArray(rq.thread)?rq.thread:[];openModal('<div class="modal-h"><h3>Request Details: '+esc(rq.student)+'</h3><div class="card-actions">'+badge(rq.status)+'<button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><dl class="kv"><dt>Student Name</dt><dd><b>'+esc(rq.student)+'</b></dd><dt>ID</dt><dd>'+esc(rq.sid||'·')+'</dd><dt>Phone Number</dt><dd>'+esc(rq.phone||'·')+'</dd><dt>Email</dt><dd>'+esc(rq.email||'·')+'</dd><dt>Requested Course</dt><dd>'+esc(rq.course)+'</dd><dt>Payment Screenshot</dt><dd>'+(rq.payLink?'<a href="'+esc(rq.payLink)+'" target="_blank" rel="noopener" class="badge info">'+ic('link')+' open link</a>':'<span class="badge mut">none</span>')+'</dd></dl>'+(rq.payLink ? (() => {
    const u = String(rq.payLink).toLowerCase().split('?')[0];
    const isImg = /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(u);
    const isPdf = /\.pdf$/.test(u);
    if (isImg) {
        return '<img src="'+esc(rq.payLink)+'" style="margin-top:12px;border-radius:14px;border:1px solid rgba(255,255,255,.15);max-height:240px;object-fit:contain;background:#0A1220;width:100%">';
    }
    if (isPdf) {
        return '<iframe src="'+esc(rq.payLink)+'#toolbar=0" style="margin-top:12px;width:100%;height:50vh;border-radius:14px;border:1px solid rgba(255,255,255,.15);background:#0A1220"></iframe><div class="help" style="margin-top:6px;font-size:11px;color:var(--mut2)">If the preview is blank, use the "open link" button above.</div>';
    }
    return '<div class="note" style="margin-top:12px">This file cannot be previewed. Use the "open link" button above to open or download it.</div>';
})() : '')+thread.map(t=>'<div class="note gold" style="margin-top:8px"><b>Reply:</b> '+esc(t.text||'')+'</div>').join('')+'<div class="toolbar" style="margin-top:16px">'+(rq.status==='pending'?'<button class="btn sm primary" data-action="er-status" data-id="'+rq.id+'" data-status="approved">'+ic('check')+'Approve</button><button class="btn sm danger" data-action="er-status" data-id="'+rq.id+'" data-status="rejected">'+ic('x')+'Reject</button>':'')+'<button class="mini danger" data-action="entity-del" data-entity="seRequests" data-id="'+rq.id+'">'+ic('trash')+'</button></div></div>');break;}
case 'team-up':case 'team-down':{const arr=state.about.team||[];const i=+a.dataset.idx;const j=act==='team-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];save();render();if(window.API?.siteSettings?.updateAboutStory){window.API.siteSettings.updateAboutStory({team:arr}).catch(e=>console.warn('[team] reorder sync failed:',e.message));}break;}
case 'gear-up':case 'gear-down':{const arr=(state.about.studio&&state.about.studio.gear)||[];const i=+a.dataset.idx;const j=act==='gear-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];save();render();if(typeof writeAboutStudio==='function'){writeAboutStudio('Gear order saved to client');}break;}
case 'faq-up':case 'faq-down':{const arr=state.services.faqs||[];const i=+a.dataset.idx;const j=act==='faq-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];save();render();if(window.API?.siteSettings?.updateFaqs){window.API.siteSettings.updateFaqs(arr).catch(e=>console.warn('[faqs] reorder sync failed:',e.message));}break;}
case 'lesson-up':case 'lesson-down':{
  const arr=state.studentEnv.lessons||[];
  const i=+a.dataset.idx;
  const it=arr[i];
  if(!it)break;
  // Swap only against the neighbouring lesson of the SAME course.
  const sameCourse=arr.filter(x=>sameId(x.course,it.course));
  const posInCourse=sameCourse.findIndex(x=>sameId(x.id,it.id));
  const swapPos=act==='lesson-up'?posInCourse-1:posInCourse+1;
  if(swapPos<0||swapPos>=sameCourse.length)break;
  const neighbor=sameCourse[swapPos];
  const j=arr.findIndex(x=>sameId(x.id,neighbor.id));
  if(j<0)break;
  [arr[i],arr[j]]=[arr[j],arr[i]];
  save();render();
  if(window.API?.courseResources){
    // Recompute `order` per course — push only this course's lessons.
    const courseOrder=arr.filter(x=>sameId(x.course,it.course));
    Promise.all(courseOrder.map((l,idx)=>{
      if(!l._backendId)return Promise.resolve();
      return window.API.courseResources.update(l._backendId,{order:idx})
        .catch(e=>console.warn('[lesson] order sync failed:',e.message));
    }));
  }
  break;
}
case 'eventtype-up':case 'eventtype-down':{
  const arr=state.services.eventTypes||[];
  const i=+a.dataset.idx;
  const j=act==='eventtype-up'?i-1:i+1;
  if(j<0||j>=arr.length)break;
  [arr[i],arr[j]]=[arr[j],arr[i]];
  save();render();
  if(window.API?.siteSettings?.updateEventTypes){
    window.API.siteSettings.updateEventTypes(arr).catch(e=>console.warn('[eventTypes] reorder sync failed:',e.message));
  }
  break;
}
case 'package-up':case 'package-down':{
  const arr=state.services.packages||[];
  const i=+a.dataset.idx;
  const j=act==='package-up'?i-1:i+1;
  if(i<0||i>=arr.length||j<0||j>=arr.length)break;
  [arr[i],arr[j]]=[arr[j],arr[i]];
  save();render();
  syncPackageOrder(arr)
    .catch(e=>{console.warn('[packages] reorder sync failed:',e.message);toast('Package order saved locally, but server sync failed: '+e.message,'err');});
  break;
}
case 'project-preview':{
    const _p=(state.portfolio.projects||[]).find(x=>String(x.id)===String(id));
    if(!_p){break;}
    const _gallery=String(_p.gallery||'').split(/[\n,]+/).map(s=>s.trim()).filter(Boolean);
    const _cat=(state.portfolio.categories||[]).find(c=>String(c.id)===String(_p.cat));
    const _cn=_cat?_cat.name:(_p.cat||'');

    const _vidRaw=String(_p.videoId||'').trim();
    let _ytId='';
    let _vmId='';
    let _vmHash='';
    if(_vidRaw){
        const _ytMatch=_vidRaw.match(/(?:youtube\.com\/(?:watch\?[^"'\s]*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
                     || (_vidRaw.match(/^[a-zA-Z0-9_-]{11}$/) ? _vidRaw.match(/^[a-zA-Z0-9_-]{11}$/) : null);
        const _vmMatch=_vidRaw.match(/vimeo\.com\/(?:video\/|channels\/[^\/]+\/|groups\/[^\/]+\/videos\/)?(\d{8,12})(?:\/([a-zA-Z0-9]+))?/);
        if(_ytMatch){
            _ytId=_ytMatch[1]||_ytMatch[0];
        } else if(_vmMatch){
            _vmId=_vmMatch[1];
            _vmHash=_vmMatch[2]||'';
        }
    }
    const _hasVideo=!!(_ytId||_vmId);
    const _videoHostHtml=_hasVideo?'<div class="sec-title" style="margin-top:14px">Video</div><div id="orit-admin-project-video"></div>':'';

    openModal(
        '<div class="modal-h"><h3>'+esc(_p.title||'Untitled')+'</h3><div class="card-actions"><span class="badge '+(_p.status==='published'?'ok':'mut')+'">'+esc(_p.status||'published')+'</span><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div>'+
        '<div class="modal-b">'+
            (_p.cover?'<img src="'+esc(_p.cover)+'" style="width:100%;border-radius:14px;margin-bottom:14px;max-height:340px;object-fit:cover" alt="">':'')+
            '<div style="font-size:11px;color:var(--gold);text-transform:uppercase;letter-spacing:.14em;margin-bottom:10px">'+esc(_cn)+' · '+esc(_p.year||'')+'</div>'+
            (_p.story?'<p style="color:var(--mut);font-size:13px;line-height:1.6;margin-bottom:14px;white-space:pre-line">'+esc(_p.story)+'</p>':'')+
            (_gallery.length?'<div class="sec-title" style="margin-top:6px">Gallery</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px">'+_gallery.map(u=>'<div style="aspect-ratio:1/1;border-radius:10px;overflow:hidden;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10)"><img src="'+esc(u)+'" style="width:100%;height:100%;object-fit:cover" alt=""></div>').join('')+'</div>':'')+
            _videoHostHtml+
        '</div>',true
    );

    // Mount the video after innerHTML so the host element exists in the DOM.
    if(_ytId && window.OritPlayer){
        const host=document.getElementById('orit-admin-project-video');
        if(host){
            window.OritPlayer.mount(host,_ytId,{autoplay:false,mute:false});
        }
    } else if(_vmId){
        const host=document.getElementById('orit-admin-project-video');
        if(host){
            const hParam=_vmHash?'&h='+_vmHash:'';
            host.innerHTML='<div class="aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl"><iframe src="https://player.vimeo.com/video/'+_vmId+'?title=0&byline=0&portrait=0'+hParam+'" style="width:100%;height:100%;border:0;aspect-ratio:16/9;border-radius:14px" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>';
        }
    }
    break;
}
case 'rental-sub-export':{
    const subs=state.rentalSubscribers||[];
    if(!subs.length){toast('No subscribers to export','warn');break;}
    const rows=[['Email','Joined','Source']];
    subs.forEach(s=>rows.push([s.email||'',s.at||'','Rental Coming Soon']));
    dl('rental-subscribers-'+new Date().toISOString().slice(0,10)+'.csv',csv(rows),'text/csv');
    toast(subs.length+' subscriber(s) exported');
    break;
}
case 'rental-sub-email':{
    const checked=[...document.querySelectorAll('.rental-subscriber-rowchk:checked')].map(cb=>cb.value).filter(Boolean);
    if(!checked.length){toast('Select at least one subscriber','warn');break;}
    openModal(
        '<div class="modal-h"><h3>Send Email to '+checked.length+' Subscriber(s)</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div>'+
        '<div class="modal-b">'+
            '<div class="note">Emails will be sent from the server via Resend. Each recipient gets their own copy — they cannot see the others.</div>'+
            '<div class="field"><label>Subject</label><input class="inp" id="rentalEmailSubject" value="ORIT Production — Rental Update"></div>'+
            '<div class="field"><label>Body</label><textarea class="inp" id="rentalEmailBody" rows="6">Hello,\n\nWe have news about the ORIT Production rental service.\n\n— ORIT Production</textarea></div>'+
            '<div class="modal-f" style="margin:14px -24px -24px;flex-wrap:wrap;gap:8px">'+
                '<button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button>'+
                '<button type="button" class="btn" data-action="rental-sub-copy-emails" data-recipients="'+esc(checked.join(','))+'">'+ic('link')+'Copy Emails</button>'+
                '<button type="button" class="btn primary" data-action="rental-sub-email-open" data-recipients="'+esc(checked.join(','))+'">'+ic('mail')+'Send Emails</button>'+
            '</div>'+
        '</div>'
    );
    break;
}
case 'rental-sub-email-open':{
    const recipients=(a.dataset.recipients||'').split(',').map(r=>r.trim()).filter(Boolean);
    const subject=document.getElementById('rentalEmailSubject')?.value||'';
    const body=document.getElementById('rentalEmailBody')?.value||'';
    if(!recipients.length){toast('No recipients selected','warn');break;}
    if(!subject.trim()){toast('Enter a subject','warn');break;}
    if(!body.trim()){toast('Enter a message body','warn');break;}
    if(a.disabled)break;
    a.disabled=true;
    const orig=a.innerHTML;
    a.innerHTML=ic('mail')+'Sending…';
    window.API.siteSettings.broadcastRentalSubscribers(recipients, subject.trim(), body)
        .then(r=>{
            const d=r?.data||{};
            const parts=[];
            if(d.queued)parts.push(d.queued+' queued');
            if(d.failed)parts.push(d.failed+' failed');
            if(d.skipped)parts.push(d.skipped+' skipped (limit)');
            toast('Emails: '+(parts.join(' · ')||'0 queued'));
            closeModal();
        })
        .catch(e=>{
            toast('Send failed: '+(e.message||'Unknown error'),'err');
            a.disabled=false;
            a.innerHTML=orig;
        });
    break;
}
case 'rental-sub-copy-emails':{
    const recipients=(a.dataset.recipients||'').split(',').map(r=>r.trim()).filter(Boolean);
    if(!recipients.length){toast('No recipients','warn');break;}
    const text=recipients.join(', ');
    const done=()=>toast(recipients.length+' email(s) copied to clipboard');
    if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(done).catch(()=>toast('Clipboard failed','warn'));}
    else{
        const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){toast('Clipboard failed','warn');}
        ta.remove();
    }
    break;
}
case 'sub-export-csv':{
    const subs=state.shop.subscribers||[];
    if(!subs.length){toast('No subscribers to export','warn');break;}
    const rows=[['Email','Joined']];
    subs.forEach(s=>rows.push([s.email||'',s.at||'']));
    dl('shop-subscribers-'+new Date().toISOString().slice(0,10)+'.csv',csv(rows),'text/csv');
    toast(subs.length+' subscriber(s) exported');
    break;
}
case 'shop-order-view':{
    const o=(state.shopOrders||[]).find(x=>String(x.id)===String(id));
    if(!o){toast('Order not found','warn');break;}
    const items=(o.items||[]).map(it=>'<tr><td>'+esc(it.productName||'')+(it.variant?'<div class="t" style="color:var(--mut2)">'+esc(it.variant)+'</div>':'')+'</td><td style="text-align:center">'+esc(it.qty||0)+'</td><td style="text-align:right">'+money(it.lineTotal||0)+'</td></tr>').join('');
    const c=o.customer||{};
    openModal(
        '<div class="modal-h"><h3>Order '+esc(o.id||'')+'</h3><div class="card-actions">'+_ordBadge(o.status)+'<button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div>'+
        '<div class="modal-b">'+
            '<dl class="kv">'+
                '<dt>Customer</dt><dd><b>'+esc(c.name||'·')+'</b> · '+esc(c.email||'')+'</dd>'+
                '<dt>Phone</dt><dd>'+esc(c.phone||'·')+'</dd>'+
                '<dt>Address</dt><dd>'+esc(c.address||'·')+'</dd>'+
                (c.notes?'<dt>Notes</dt><dd>'+esc(c.notes)+'</dd>':'')+
                '<dt>Received</dt><dd>'+fdt(o.createdAt||'')+'</dd>'+
                '<dt>Payment</dt><dd><span class="badge mut">'+esc(o.paymentMethod||'manual')+'</span></dd>'+
            '</dl>'+
             (o.kind==='rental'&&o.rental?'<div class="note gold" style="margin-top:6px"><b>Rental Order</b><br>'+
                'Item: <b>'+esc(o.rental.itemName||'')+'</b><br>'+
                'Period: '+esc(o.rental.startDate||'')+' → '+esc(o.rental.endDate||'')+'<br>'+
                'Duration: '+esc(String(o.rental.days||0))+' day(s) · Rate: '+money(o.rental.rate||0)+' · Deposit: '+money(o.rental.deposit||0)+
                '</div>':'')+
            '<div class="sec-title">Items</div>'+
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Item</th><th>Qty</th><th>Total</th></tr></thead><tbody>'+items+'</tbody></table></div>'+
            (o.screenshotUrl?'<div class="sec-title">Payment Screenshot</div><a href="'+esc(o.screenshotUrl)+'" target="_blank" rel="noopener"><img src="'+esc(o.screenshotUrl)+'" style="width:100%;max-height:340px;object-fit:contain;border-radius:14px;border:1px solid rgba(255,255,255,.15);background:#0A1220" alt="Payment screenshot"></a>':'<div class="note warnnote">No payment screenshot uploaded.</div>')+
            '<div class="field" style="margin-top:14px"><label>Admin Note</label><input class="inp" id="shopOrderNote" value="'+esc(o.adminNote||'')+'" placeholder="Optional note for this order"></div>'+
            '<div class="field"><label>Tracking / Shipping Info</label><input class="inp" id="shopOrderTracking" value="'+esc(o.trackingInfo||'')+'" placeholder="e.g. EMS tracking number"></div>'+
            '<div class="toolbar" style="margin-top:16px">'+
    (o.kind==='rental'
        ? ['pending','verified','active','returned','completed','cancelled','refunded'].map(s=>'<button class="btn sm '+((o.status===s)?'primary':'')+'" data-action="shop-order-status" data-id="'+esc(o.id)+'" data-status="'+s+'">'+esc(s)+'</button>').join('')
        : ['pending','verified','processing','fulfilled','delivered','cancelled','refunded'].map(s=>'<button class="btn sm '+((o.status===s)?'primary':'')+'" data-action="shop-order-status" data-id="'+esc(o.id)+'" data-status="'+s+'">'+esc(s)+'</button>').join(''))+
'</div>'+
        '</div>',true
    );
    break;
}
case 'shop-order-status':{
    const oid=a.dataset.id;
    const ns=a.dataset.status;
    if(!oid||!ns)break;
    a.disabled=true;
    try{
        const note=document.getElementById('shopOrderNote')?.value||'';
        const tracking=document.getElementById('shopOrderTracking')?.value||'';
        const r=await window.API.shopOrders.updateStatus(oid,ns,note,tracking);
        const updated=r?.data?.order;
        if(updated){
            const idx=(state.shopOrders||[]).findIndex(x=>String(x.id)===String(oid));
            if(idx>-1)state.shopOrders[idx]=updated;
        }
        // Sync rental item availability when status changes
        if(updated && updated.kind==='rental' && updated.rental && updated.rental.itemId){
            const items=state.rental.inventory||[];
            const ri=items.findIndex(it=>sameId(it.id,updated.rental.itemId));
                        if(ri>-1){
                const item = items[ri];
                let newAvail=item.availability||'available';
                let newReturn=item.returnDate||'';
                if(!Array.isArray(item.blockedDates)) item.blockedDates = [];
                const blockId = 'order-' + String(updated.id);
                if(ns==='verified'||ns==='active'){
                    newAvail='rented';
                    newReturn=updated.rental.endDate||'';
                    const block = {
                        id: blockId,
                        start: updated.rental.startDate,
                        end: updated.rental.endDate,
                        type: 'booking',
                        reason: 'Rental order ' + String(updated.id)
                    };
                    const bi = item.blockedDates.findIndex(b => b.id === blockId);
                    if(bi > -1) item.blockedDates[bi] = block;
                    else item.blockedDates.push(block);
                }
                else if(ns==='returned'||ns==='completed'||ns==='cancelled'||ns==='refunded'){
                    const activeOrders = (state.shopOrders || [])
                        .filter(o => o && o.kind === 'rental' && o.rental && o.rental.itemId
                            && sameId(o.rental.itemId, item.id)
                            && (o.status === 'verified' || o.status === 'active'));
                    const activeOrderIds = new Set(activeOrders.map(o => 'order-' + String(o.id)));
                    const manuallyUnavailable = ['maintenance', 'retired'].includes(String(item.availability || '').toLowerCase());
                    newAvail = manuallyUnavailable ? item.availability : (activeOrders.length ? 'rented' : 'available');
                    newReturn = newAvail === 'rented'
                        ? activeOrders.map(o => o.rental.endDate || '').filter(Boolean).sort().pop() || ''
                        : '';
                    item.blockedDates = item.blockedDates.filter(b => {
                        if (b.id === blockId) return false;
                        if (b.type === 'booking' && !activeOrderIds.has(b.id)) return false;
                        return true;
                    });
                }
                item.availability=newAvail;
                item.returnDate=newReturn;
                if(window.API?.siteSettings?.updateRentalItems){
                    window.API.siteSettings.updateRentalItems(items)
                        .then(()=>console.log('[rental] ✅ booking block synced for', item.name))
                        .catch(e=>console.warn('[rental avail sync] failed:',e.message));
                }
            }
        }
        toast('Order '+oid+' → '+ns);
        closeModal();
        rerender();
    }catch(e){
        toast('Failed: '+(e.message||'unknown'),'err');
        a.disabled=false;
    }
    break;
}
case 'shop-orders-refresh':{
    a.disabled=true;
    try{
        const r=await window.API.shopOrders.list();
        state.shopOrders=r?.data?.orders||[];
        toast(state.shopOrders.length+' order(s) loaded');
        rerender();
    }catch(e){
        toast('Refresh failed: '+(e.message||'unknown'),'err');
    }finally{
        a.disabled=false;
    }
    break;
}
case 'sub-email-selected':{
    const checked=[...document.querySelectorAll('.subscriber-rowchk:checked')].map(cb=>cb.value).filter(Boolean);
    if(!checked.length){toast('Select at least one subscriber','warn');break;}
    openModal(
        '<div class="modal-h"><h3>Send Email to '+checked.length+' Subscriber(s)</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div>'+
        '<div class="modal-b">'+
            '<div class="note">Emails will be sent from the server via Resend. Each recipient gets their own copy — they cannot see the others. If sending fails, use <b>Copy Emails</b> as a fallback.</div>'+
            '<div class="field"><label>Subject</label><input class="inp" id="subEmailSubject" value="ORIT Production — Shop Update"></div>'+
            '<div class="field"><label>Body</label><textarea class="inp" id="subEmailBody" rows="6">Hello,\n\nWe have news about the ORIT Production shop.\n\n— ORIT Production</textarea></div>'+
            '<div class="modal-f" style="margin:14px -24px -24px;flex-wrap:wrap;gap:8px">'+
    '<button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button>'+
    '<button type="button" class="btn" data-action="sub-copy-emails" data-recipients="'+esc(checked.join(','))+'">'+ic('link')+'Copy Emails</button>'+
    '<button type="button" class="btn primary" data-action="sub-email-open" data-recipients="'+esc(checked.join(','))+'">'+ic('mail')+'Send Emails</button>'+
'</div>'+
        '</div>'
    );
    break;
}
case 'sub-email-open':{
    const recipients=(a.dataset.recipients||'').split(',').map(r=>r.trim()).filter(Boolean);
    const subject=document.getElementById('subEmailSubject')?.value||'';
    const body=document.getElementById('subEmailBody')?.value||'';
    if(!recipients.length){toast('No recipients selected','warn');break;}
    if(!subject.trim()){toast('Enter a subject','warn');break;}
    if(!body.trim()){toast('Enter a message body','warn');break;}
    if(a.disabled)break;
    a.disabled=true;
    const orig=a.innerHTML;
    a.innerHTML=ic('mail')+'Sending…';
    window.API.siteSettings.broadcastShopSubscribers(recipients, subject.trim(), body)
        .then(r=>{
            const d=r?.data||{};
            const parts=[];
            if(d.queued)parts.push(d.queued+' queued');
            if(d.failed)parts.push(d.failed+' failed');
            if(d.skipped)parts.push(d.skipped+' skipped (limit)');
            toast('Emails: '+(parts.join(' · ')||'0 queued'));
            closeModal();
        })
        .catch(e=>{
            toast('Send failed: '+(e.message||'Unknown error'),'err');
            a.disabled=false;
            a.innerHTML=orig;
        });
    break;
}
case 'sub-copy-emails':{
    const recipients=(a.dataset.recipients||'').split(',').map(r=>r.trim()).filter(Boolean);
    if(!recipients.length){toast('No recipients','warn');break;}
    const text=recipients.join(', ');
    const done=()=>toast(recipients.length+' email(s) copied to clipboard');
    if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(done).catch(()=>toast('Clipboard failed','warn'));}
    else{
        const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){toast('Clipboard failed','warn');}
        ta.remove();
    }
    break;
}
case 'reload-categories':{
    closeModal();
    if(typeof loadFromBackend==='function'){
        loadFromBackend().then(()=>toast('Categories reloaded — reopen the project form')).catch(()=>toast('Reload failed','warn'));
    } else {
        toast('Cannot reload','warn');
    }
    break;
}
case 'pcategory-up':case 'pcategory-down':{const arr=state.portfolio.categories||[];const i=+a.dataset.idx;const j=act==='pcategory-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];save();render();if(window.API?.siteSettings?.updatePortfolioCategories){window.API.siteSettings.updatePortfolioCategories(arr).catch(e=>console.warn('[pcategories] reorder sync failed:',e.message));}break;}
case 'project-up':case 'project-down':{const arr=state.portfolio.projects||[];const i=+a.dataset.idx;const j=act==='project-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];save();render();if(window.API?.siteSettings?.updatePortfolioProjects){window.API.siteSettings.updatePortfolioProjects(arr).catch(e=>console.warn('[projects] reorder sync failed:',e.message));}break;}
case 'cat-reassign-del':{
    const deleteId=a.dataset.id;
    const replacement=document.getElementById('reassignCategory')?.value;
    if(!replacement){toast('Choose a replacement category','warn');break;}
    let count=0;
    (state.portfolio.projects||[]).forEach(p=>{ if(sameId(p.cat,deleteId)){ p.cat=replacement; count++; } });
    const arr=state.portfolio.categories;
    const i=arr.findIndex(x=>sameId(x.id,deleteId));
    if(i>-1) arr.splice(i,1);
    if(window.API?.siteSettings?.updatePortfolioCategories){
        window.API.siteSettings.updatePortfolioCategories(arr).catch(e=>console.warn('[pcategories] delete sync failed:',e.message));
    }
    if(window.API?.siteSettings?.updatePortfolioProjects){
        window.API.siteSettings.updatePortfolioProjects(state.portfolio.projects).catch(e=>console.warn('[projects] reassign sync failed:',e.message));
    }
    closeModal();
    log('reassigned '+count+' project(s) then deleted category','portfolio');
    toast('Reassigned '+count+' project(s) and deleted category');
    rerender();
    break;
}
case 'nav-up':case 'nav-down':{const arr=state.navbar.items||[];const i=+a.dataset.idx;const j=act==='nav-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];save();render();syncProofSettings('Navigation saved to client');break;}
case 'team-reassign-del':{
    const deleteId=a.dataset.id;
    const target=(state.about.team||[]).find(x=>sameId(x.id,deleteId));
    if(!target){toast('Team member not found','warn');break;}
    const replacement=document.getElementById('reassignInstructor')?.value;
    if(!replacement){toast('Choose a replacement instructor','warn');break;}
    let count=0;
    (state.academy.courses||[]).forEach(c=>{
        if(sameId(c.instructor,deleteId)){ c.instructor=replacement; count++; }
    });
    const arr=state.about.team;
    const i=arr.findIndex(x=>sameId(x.id,deleteId));
    if(i>-1) arr.splice(i,1);
    if(window.API?.siteSettings?.updateAboutStory){
        window.API.siteSettings.updateAboutStory({team:arr}).catch(e=>console.warn('[team] reassign delete sync failed:',e.message));
    }
    closeModal();
    log('reassigned '+count+' course(s) then deleted team member','team');
    toast('Reassigned '+count+' course(s) and deleted team member');
    rerender();
    break;
}
case 'curated-up':case 'curated-down':{const arr=state.home.curated.projectIds;const i=+a.dataset.idx;const j=act==='curated-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];rerender();syncProofSettings('Curated work saved to client');break;}
case 'curated-del':state.home.curated.projectIds.splice(+a.dataset.idx,1);rerender();syncProofSettings('Curated work saved to client');break;
case 'curated-add':{const v=$('#curatedAdd').value;if(v&&!state.home.curated.projectIds.includes(v)){state.home.curated.projectIds.push(v);log('added curated highlight','home');rerender();syncProofSettings('Curated work saved to client');}break;}
case 'curated-work-add':openCuratedWorkForm(null);break;
case 'curated-work-edit':{const work=state.home.curated.customWorks[+a.dataset.idx];if(work)openCuratedWorkForm(work);break;}
case 'curated-work-image':{const work=state.home.curated.customWorks[+a.dataset.idx];if(work&&work.images?.length>1){const count=work.images.length;work.previewIndex=(Number(work.previewIndex||0)+Number(a.dataset.direction)+count)%count;save();rerender();syncProofSettings('Curated work preview saved to client');}break;}
case 'curated-work-up':case 'curated-work-down':{const arr=state.home.curated.customWorks;const i=+a.dataset.idx;const j=act==='curated-work-up'?i-1:i+1;if(j<0||j>=arr.length)break;[arr[i],arr[j]]=[arr[j],arr[i]];rerender();syncProofSettings('Curated work saved to client');break;}
case 'curated-work-del':{const removed=state.home.curated.customWorks.splice(+a.dataset.idx,1)[0];if(removed?.id===state.home.curated.featuredWorkId)state.home.curated.featuredWorkId='';rerender();syncProofSettings('Curated work saved to client');break;}
case 'curated-feature':{const arr=state.home.curated.customWorks;const i=+a.dataset.idx;if(i>=0&&i<arr.length){const work=arr.splice(i,1)[0];arr.unshift(work);state.home.curated.featuredWorkId=String(work.id);log('selected curated work as large feature','home');toast('Selected as the large feature');}rerender();syncProofSettings('Curated layout saved to client');break;}
case 'logo-add':{
const categories=state.portfolio.categories||[];
const categoryOptions=categories.map(c=>'<option value="'+esc(c.id)+'" '+(String(c.id)==='portrait'?'selected':'')+'>'+esc(c.name)+'</option>').join('');
openModal('<div class="modal-h"><h3>Add Client Logo</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="brand-logo"><details class="hero-acc"><summary class="hero-acc-h"><span>Logo Name (optional)</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Logo Name</label><input class="inp" name="title" maxlength="80" placeholder="e.g. VOGUE"></div></div></details><div class="field"><label>Logo Image</label>'+fieldInput({k:'image',t:'media'},'')+'<div class="help">Pick an image from the Media Library, or use Upload inside the picker.</div></div><div class="field"><label>Portfolio Category</label><select class="inp" name="category" required>'+categoryOptions+'</select></div><div class="modal-f" style="margin:14px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('check')+'Save</button></div></form></div>');
break;
}
case 'logo-edit':{
const logo=state.home.proof.logos.find(l=>String(l.id)===String(id));
if(!logo){toast('Logo could not be found','warn');break;}
const categories=state.portfolio.categories||[];
const categoryOptions=categories.map(c=>'<option value="'+esc(c.id)+'" '+(String(c.id)===String(logo.category)?'selected':'')+'>'+esc(c.name)+'</option>').join('');
openModal('<div class="modal-h"><h3>Edit Client Logo</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="brand-logo" data-id="'+esc(logo.id)+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Logo Name (optional)</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Logo Name</label><input class="inp" name="title" value="'+esc(logo.title||'')+'" maxlength="80" placeholder="e.g. VOGUE"></div></div></details><div class="field"><label>Logo Image</label>'+fieldInput({k:'image',t:'media'},logo.image)+'<div class="help">Pick an image from the Media Library, or use Upload inside the picker.</div></div><div class="field"><label>Portfolio Category</label><select class="inp" name="category" required>'+categoryOptions+'</select></div><div class="modal-f" style="margin:14px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('check')+'Save Changes</button></div></form></div>');
break;
}
case 'logo-del':{
state.home.proof.logos.splice(+a.dataset.idx,1);
log('removed client logo','home');
rerender();
syncProofSettings();
break;
}
case 'ts-new':openModal('<div class="modal-h"><h3>Add Testimonial</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="ts"><details class="hero-acc"><summary class="hero-acc-h"><span>Client Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Name (English)</label><input class="inp" name="name" required></div><div class="field"><label>Name (Amharic / አማርኛ)</label><input class="inp" name="nameAm"></div></div></details><div class="field"><label>Photo</label>'+fieldInput({k:'photo',t:'media'},'')+'</div><details class="hero-acc"><summary class="hero-acc-h"><span>Quote</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Quote (English)</label><textarea class="inp" name="quote" rows="3"></textarea></div><div class="field"><label>Quote (Amharic / አማርኛ)</label><textarea class="inp" name="quoteAm" rows="3"></textarea></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Project</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Project (English)</label><input class="inp" name="project"></div><div class="field"><label>Project (Amharic / አማርኛ)</label><input class="inp" name="projectAm"></div></div></details><div class="modal-f" style="margin:14px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('check')+'Save</button></div></form></div>');break;
case 'ts-edit':{const t=state.testimonials.find(x=>String(x.id)===String(id));if(!t){toast('Testimonial could not be found','warn');break;}openModal('<div class="modal-h"><h3>Edit Testimonial</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><form data-form="ts" data-id="'+esc(t.id)+'"><details class="hero-acc"><summary class="hero-acc-h"><span>Client Name</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Name (English)</label><input class="inp" name="name" value="'+esc(t.name)+'" required></div><div class="field"><label>Name (Amharic / አማርኛ)</label><input class="inp" name="nameAm" value="'+esc(t.nameAm||'')+'"></div></div></details><div class="field"><label>Photo</label>'+fieldInput({k:'photo',t:'media'},t.photo||'')+'</div><details class="hero-acc"><summary class="hero-acc-h"><span>Quote</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Quote (English)</label><textarea class="inp" name="quote" rows="3">'+esc(t.quote||'')+'</textarea></div><div class="field"><label>Quote (Amharic / አማርኛ)</label><textarea class="inp" name="quoteAm" rows="3">'+esc(t.quoteAm||'')+'</textarea></div></div></details><details class="hero-acc"><summary class="hero-acc-h"><span>Project</span><i class="ph ph-caret-down hero-acc-chev"></i></summary><div class="hero-acc-b"><div class="field"><label>Project (English)</label><input class="inp" name="project" value="'+esc(t.project||'')+'"></div><div class="field"><label>Project (Amharic / አማርኛ)</label><input class="inp" name="projectAm" value="'+esc(t.projectAm||'')+'"></div></div></details><div class="modal-f" style="margin:14px -24px -24px"><button type="button" class="btn" data-action="modal-close">'+ic('x')+'Cancel</button><button class="btn primary" type="submit">'+ic('check')+'Save</button></div></form></div>');break;}
case 'ts-del':state.testimonials=state.testimonials.filter(x=>String(x.id)!==String(id));toast('Testimonial deleted','warn');syncProofSettings('Testimonials saved to client');rerender();break;
case 'ts-up':case 'ts-down':{
    const arr=state.testimonials;
    const i=+a.dataset.idx;
    const j=act==='ts-up'?i-1:i+1;
    if(j<0||j>=arr.length)break;
    [arr[i],arr[j]]=[arr[j],arr[i]];
    save();
    rerender();
    syncProofSettings('Testimonials saved to client');
    break;
}
case 'pay-add':
    state.academy.regForm.paymentAccounts.push({id:uid(),bank:'Bank',number:''});
    rerender();
    break;
case 'pay-del':
    state.academy.regForm.paymentAccounts.splice(+a.dataset.idx,1);
    rerender();
    break;
case 'pay-save':{
    if (!window.API?.siteSettings?.updateAcademyForm) {
        toast('Backend not available', 'warn');
        break;
    }
    a.disabled = true;
    const _orig = a.innerHTML;
    a.innerHTML = ic('reset') + 'Saving…';
    window.API.siteSettings.updateAcademyForm({
        fields: state.academy.regForm.fields,
        paymentAccounts: state.academy.regForm.paymentAccounts || []
    })
    .then(() => { save(); toast('Payment accounts saved to client'); })
    .catch(e => toast('Save failed: ' + e.message, 'warn'))
    .finally(() => { a.disabled = false; a.innerHTML = _orig; });
    break;
}case 'code-gen':state.academy.accessCodes.push({id:uid(),code:'ORIT-ACAD-'+Math.random().toString(36).slice(2,7).toUpperCase(),status:'active'});log('generated access code','academy');rerender();break;
case 'code-revoke':{const c=state.academy.accessCodes.find(x=>x.id===id);c.status=c.status==='active'?'revoked':'active';rerender();break;}
case 'rf-clear':
    window.__rf = { mode:'all', status:'all', q:'', sort:'newest' };
    render();
    toast('Filters cleared');
    break;case 'booking-detail':{const b=state.bookings.find(x=>String(x.id)===String(id));if(!b){toast('Booking could not be found','warn');break;}const rawAttachment=b.attachment;const attachmentUrl=typeof rawAttachment==='string'?rawAttachment:(rawAttachment&& (rawAttachment.url||rawAttachment.file_url||rawAttachment.path))||'';const attachmentHtml=(() => {
    if(!attachmentUrl) return '';
    const u = String(attachmentUrl).toLowerCase().split('?')[0];
    const isImg = /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(u);
    const isPdf = /\.pdf$/.test(u);
    const header = '<div class="sec-title">Attachment</div><a class="badge info" href="'+esc(attachmentUrl)+'" target="_blank" rel="noopener">'+ic('external')+'Open in new tab</a>';
    if(isImg){
        return header + '<img src="'+esc(attachmentUrl)+'" alt="Booking attachment" style="display:block;margin-top:12px;border-radius:14px;border:1px solid rgba(255,255,255,.15);max-height:320px;max-width:100%;object-fit:contain;background:#0A1220">';
    }
    if(isPdf){
        return header + '<iframe src="'+esc(attachmentUrl)+'#toolbar=0" style="display:block;margin-top:12px;width:100%;height:60vh;border-radius:14px;border:1px solid rgba(255,255,255,.15);background:#0A1220"></iframe><div class="help" style="margin-top:6px;font-size:11px;color:var(--mut2)">If the preview is blank, use "Open in new tab".</div>';
    }
    return header + '<div class="note" style="margin-top:12px">This file cannot be previewed in the modal. Use the button above to download or open it.</div>';
})();openModal('<div class="modal-h"><h3>Booking '+esc(b.ref)+'</h3><div class="card-actions">'+badge(b.status)+'<button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><dl class="kv"><dt>Client</dt><dd><b>'+esc(b.client)+'</b> · '+esc(b.phone)+'</dd><dt>Address</dt><dd>'+esc(b.address||'·')+'</dd><dt>Event Type</dt><dd>'+esc(b.event)+'</dd><dt>Occasion Date</dt><dd>'+fdate(b.date)+'</dd><dt>Time</dt><dd>'+esc(formatBookingTime(b.time))+'</dd><dt>Services</dt><dd>'+b.services.map(esc).join(', ')+'</dd><dt>Total</dt><dd><b>'+money(b.total)+'</b></dd><dt>Notes</dt><dd>'+esc(b.notes||'·')+'</dd><dt>Received</dt><dd>'+fdt(b.at)+'</dd></dl>'+attachmentHtml+'<div class="toolbar" style="margin:18px 0 0"><button class="btn sm primary" data-action="booking-status" data-id="'+b.id+'" data-status="confirmed">'+ic('check')+'Confirm + Notify</button><button class="btn sm" data-action="booking-status" data-id="'+b.id+'" data-status="cancelled">'+ic('x')+'Cancel</button><button class="btn sm" data-action="booking-status" data-id="'+b.id+'" data-status="completed">'+ic('star')+'Complete</button><button class="btn sm" data-action="booking-receipt" data-id="'+b.id+'">'+ic('download')+'Receipt</button></div></div>');break;}
case 'booking-status':{
    const b=state.bookings.find(x=>sameId(x.id,id));
    if(!b){toast('Booking could not be found','warn');break;}
    const newStatus=a.dataset.status;
    const targetId=b._backendId||b.id;
    if(!targetId){toast('Missing booking ID','warn');break;}
    a.disabled=true;
    try{
        // Re-fetch the latest status from the server before writing.
        // This catches the case where another admin changed it while this modal was open.
        let serverStatus = null;
        try{
            const list = await window.API.bookings.list();
            const fresh = (list?.data?.bookings || []).find(x => sameId(x._backendId || x.id, targetId));
            serverStatus = fresh?.status || null;
        }catch(e){ /* non-fatal */ }

        if(serverStatus && serverStatus !== b.status){
            console.warn('[booking-status] race detected:', {local: b.status, server: serverStatus});
            toast('This booking was changed by another admin to "'+serverStatus+'" while you were viewing it. Refreshing…','warn');
            b.status = serverStatus;
            closeModal();
            rerender();
            break;
        }

        await window.API.bookings.updateStatus(targetId,newStatus);
        b.status=newStatus;
        log('set booking '+b.ref+' → '+b.status,'booking');
        notify('booking','Booking '+b.ref+' '+b.status+', client notified');
        toast('Booking '+b.status);
        closeModal();
        rerender();
    }catch(err){
        console.error('[booking-status] backend sync failed:',err);
        toast('Failed: '+(err.message||'Unknown error'),'err');
    }finally{
        a.disabled=false;
    }
    break;
}
case 'booking-receipt':{
    const b=state.bookings.find(x=>sameId(x.id,id));
    if(!b){toast('Booking not found','warn');break;}
    const pdf = buildBookingPdf(b);
    const blob = new Blob([pdf], { type: 'application/pdf' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (b.ref || 'booking') + '-receipt.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('PDF receipt downloaded');
    break;
}
case 'sel-all':$$('.rowchk[data-kind="'+a.dataset.kind+'"]').forEach(c=>c.checked=a.checked);break;
case 'bulk-booking':{
    const selected=$$('.rowchk[data-kind="booking"]:checked');
    const bookings=selected.map(c=>state.bookings.find(b=>sameId(b.id,c.dataset.id))).filter(Boolean);
    if(!bookings.length){toast('Select bookings first','warn');break;}
    const action=a.dataset.status==='__del'?'delete':a.dataset.status;
    if(!['confirmed','cancelled','delete'].includes(action)){toast('Invalid booking action','warn');break;}
    if(bookings.some(b=>!Number.isSafeInteger(Number(b._backendId||b.id))||Number(b._backendId||b.id)<=0)){
        toast('One or more selected bookings are not linked to a database record','warn');
        break;
    }
    if(action==='delete'&&!confirm('Permanently delete '+bookings.length+' selected booking(s)? This cannot be undone.'))break;
    a.disabled=true;
    try{
        const ids=bookings.map(b=>Number(b._backendId||b.id));
        const result=await window.API.bookings.bulkAction(ids,action);
        if(!result?.success||result.data?.count!==ids.length)throw new Error('The server did not confirm all selected bookings');
        if(action==='delete'){
            const removed=new Set(bookings.map(b=>String(b.id)));
            state.bookings=state.bookings.filter(b=>!removed.has(String(b.id)));
        }else{
            bookings.forEach(b=>{b.status=action;});
        }
        log('bulk '+action+' '+ids.length+' booking(s)','booking');
        toast(action==='delete'?ids.length+' booking(s) permanently deleted':ids.length+' booking(s) '+action);
        rerender();
    }catch(error){
        console.error('[bulk-booking] Database action failed:',error);
        toast('Booking action failed: '+(error.message||'Could not update the database'),'warn');
    }finally{
        a.disabled=false;
    }
    break;
}
case 'bulk-reg':{
    const ids=$$('.rowchk[data-kind="reg"]:checked').map(c=>c.dataset.id);
    const action=a.dataset.status;

    // ---- CANCEL: just unselect everything ----
    if(action==='__clear'){
        $$('.rowchk[data-kind="reg"]').forEach(c=>{
            c.checked=false;
            const tr=c.closest('tr');if(tr)tr.style.background='';
        });
        const master=document.querySelector('input[data-action="sel-all"][data-kind="reg"]');
        if(master)master.checked=false;
        toast('Selection cleared');
        break;
    }

    if(!ids.length){toast('Select registrations first','warn');break;}

    // ---- DELETE: remove from DB + locally ----
if(action==='__del'){
    const toDelete = ids.map(i2 => state.academy.registrations.find(x=>sameId(x.id,i2))).filter(Boolean);
    let okCount = 0;

    Promise.all(toDelete.map(r => {
        if (r._backendId && window.API?.enrollmentRequests?.remove) {
            return window.API.enrollmentRequests.remove(r._backendId)
                .then(() => { okCount++; })
                .catch(e => console.warn('[bulk-reg] delete failed for', r._backendId, e.message));
        }
        return Promise.resolve();
    })).then(() => {
        state.academy.registrations = state.academy.registrations.filter(x => !ids.includes(String(x.id)));
        save();
        log('bulk deleted '+ids.length+' registration(s)','academy');
        toast(ids.length+' registration(s) deleted permanently','warn');
        rerender();
    });
    break;
}

        // ---- Approve / Reject (DB values directly) ----
    ids.forEach(i2=>{
        const r=state.academy.registrations.find(x=>sameId(x.id,i2));
        if(!r)return;
        r.status=action;   // 'approved' or 'rejected'
        if(r._backendId && window.API?.enrollmentRequests){
            window.API.enrollmentRequests.updateStatus(r._backendId,action)
                .catch(e=>console.warn('[bulk-reg] status sync:',e.message));
        }
    });
    log('bulk updated '+ids.length+' registration(s) to '+action,'academy');
    toast(ids.length+' registration(s) '+action);
    rerender();
    break;
}case 'reg-detail':{const r=state.academy.registrations.find(x=>sameId(x.id,id));if(!r){toast('Registration could not be found','warn');break;}openModal('<div class="modal-h"><h3>Registration '+esc(r.ref)+'</h3><div class="card-actions">'+badge(r.status)+'<button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><dl class="kv"><dt>Student</dt><dd><b>'+esc(r.student)+'</b> · '+esc(r.age||'')+' · '+esc(r.gender||'')+'</dd><dt>Email / Phone</dt><dd>'+esc(r.email)+' · '+esc(r.phone)+'</dd><dt>Learning Type</dt><dd>'+esc(r.mode)+'</dd><dt>Courses</dt><dd>'+(Array.isArray(r.courses)?r.courses.map(esc).join(', '):esc(r.courses||'·'))+'</dd><dt>Total Bill</dt><dd><b>'+money(r.total)+'</b></dd><dt>Notes</dt><dd>'+esc(r.notes||'·')+'</dd></dl>'+(r.proof ? (() => {
    const u = String(r.proof).toLowerCase().split('?')[0];
    const isImg = /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(u);
    const isPdf = /\.pdf$/.test(u);
    if (isImg) {
        return '<div class="sec-title">Payment Receipt</div><img src="'+esc(r.proof)+'" style="border-radius:14px;max-height:260px;border:1px solid rgba(255,255,255,.15);object-fit:contain;background:#0A1220">';
    }
    if (isPdf) {
        return '<div class="sec-title">Payment Receipt</div><iframe src="'+esc(r.proof)+'#toolbar=0" style="width:100%;height:50vh;border-radius:14px;border:1px solid rgba(255,255,255,.15);background:#0A1220"></iframe>';
    }
    return '<div class="sec-title">Payment Receipt</div><div class="note"><a href="'+esc(r.proof)+'" target="_blank" rel="noopener">Open file</a> — inline preview not available for this format.</div>';
})() : '')+'<div class="toolbar" style="margin:18px 0 0"><button class="btn sm primary" data-action="reg-status" data-id="'+r.id+'" data-status="approved">'+ic('check')+'Approve + Notify</button><button class="btn sm" data-action="reg-status" data-id="'+r.id+'" data-status="rejected">'+ic('x')+'Reject</button><button class="btn sm" data-action="reg-receipt" data-id="'+r.id+'">'+ic('download')+'Receipt</button></div>',true);break;}
case 'reg-status':{
    const r=state.academy.registrations.find(x=>sameId(x.id,id));
    if(!r){toast('Registration could not be found','warn');break;}
    const newStatus=a.dataset.status;
    r.status=newStatus;
    if(r._backendId&&window.API?.enrollmentRequests){
        window.API.enrollmentRequests.updateStatus(r._backendId,newStatus)
            .catch(e=>console.warn('[registration] status sync failed:',e.message));
    }
    log('set registration '+r.ref+' → '+newStatus,'academy');
    notify('academy','Registration '+r.ref+' '+newStatus+', student notified');
    toast('Registration '+newStatus);
    closeModal();rerender();break;
}
case 'reg-receipt':{const r=state.academy.registrations.find(x=>sameId(x.id,id));if(!r){toast('Registration could not be found','warn');break;}dl(r.ref+'-invoice.txt',state.academy.regForm.receipt.replace('{id}',r.ref).replace('{student}',r.student).replace('{total}',money(r.total))+'\nCourses: '+(Array.isArray(r.courses)?r.courses.join(', '):r.courses||''));toast('Invoice downloaded');break;}
case 'inq-star':{
    const x=state.contact.inquiries.find(y=>sameId(y.id,id));
    if(!x) break;
    x.starred=!x.starred;
    if(x._backendId && window.API && window.API.inquiries){
        window.API.inquiries.update(x._backendId, { starred: x.starred }).catch(e=>console.warn('[inquiry] star sync:',e.message));
    }
    rerender();
    break;
}
case 'inq-detail':{
    const x=state.contact.inquiries.find(y=>sameId(y.id,id));
    if(!x){ toast('Not found','warn'); break; }
    x.read=true;
    if(x._backendId && window.API && window.API.inquiries){
        window.API.inquiries.update(x._backendId, { read: true }).catch(()=>{});
    }
    save();

    const reportExtras = x.type==='report'
        ? '<dt>Issue Type</dt><dd>'+esc(x.issue_type||'·')+'</dd>'+
          (x.screenshot_url?'<dt>Screenshot</dt><dd><a class="badge info" href="'+esc(x.screenshot_url)+'" target="_blank" rel="noopener">'+ic('external')+' open</a></dd>':'')
        : '';

    const screenshotPreview = (x.type === 'report' && x.screenshot_url) ? (() => {
        const u = String(x.screenshot_url).toLowerCase().split('?')[0];
        const isImg = /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(u);
        const isPdf = /\.pdf$/.test(u);
        if (isImg) {
            return '<div class="sec-title">Screenshot</div><img src="'+esc(x.screenshot_url)+'" style="border-radius:14px;border:1px solid rgba(255,255,255,.15);max-height:320px;object-fit:contain;background:#0A1220;width:100%">';
        }
        if (isPdf) {
            return '<div class="sec-title">Screenshot</div><iframe src="'+esc(x.screenshot_url)+'#toolbar=0" style="width:100%;height:50vh;border-radius:14px;border:1px solid rgba(255,255,255,.15);background:#0A1220"></iframe><div class="help" style="margin-top:6px;font-size:11px;color:var(--mut2)">If the preview is blank, use the open link above.</div>';
        }
        return '<div class="sec-title">Screenshot</div><div class="note">This file cannot be previewed inline. Use the open link above.</div>';
    })() : '';

    const threadHtml = (Array.isArray(x.thread) ? x.thread : []).map(t =>
        '<div class="note ' + (t.from === 'admin' ? 'gold' : '') + '" style="margin-top:8px">' +
            '<b>' + (t.from === 'admin' ? 'You' : 'Student') + ' replied:</b> ' + esc(t.text || '') +
        '</div>'
    ).join('');

    openModal(
        '<div class="modal-h"><h3>'+esc(x.subject)+'</h3><div class="card-actions">'+badge(x.status)+'<button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div>'+
        '<div class="modal-b">'+
            '<dl class="kv">'+
                '<dt>From</dt><dd><b>'+esc(x.name)+'</b> · '+esc(x.email)+(x.phone?' · '+esc(x.phone):'')+'</dd>'+
                reportExtras+
                '<dt>Received</dt><dd>'+fdt(x.at)+'</dd>'+
            '</dl>'+
            '<div class="note" style="margin-top:12px">'+esc(x.msg)+'</div>'+threadHtml+(needsAdminAttention(x) ? '<div class="note warnnote" style="margin-top:12px">⚠️ Waiting on your reply — student is expecting a response.</div>' : '')+
            screenshotPreview+
            '<div class="field" style="margin-top:14px"><label>Reply (email)</label><textarea class="inp" id="inqReply" rows="3" placeholder="Write your reply…"></textarea></div>'+
            '<div class="toolbar">'+
                '<select class="inp" id="inqStatus" style="width:auto">'+
                    '<option value="new" '+(x.status==='new'?'selected':'')+'>new</option>'+
                    '<option value="pending" '+(x.status==='pending'?'selected':'')+'>pending</option>'+
                    '<option value="resolved" '+(x.status==='resolved'?'selected':'')+'>resolved</option>'+
                '</select>'+
                '<button class="btn primary sm" data-action="inq-reply" data-id="'+x.id+'">'+ic('mail')+'Send Reply</button>'+
                '<button class="btn sm" data-action="inq-archive" data-id="'+x.id+'">'+ic('trash')+'Archive</button>'+
            '</div>'+
        '</div>'
    );
    render();
    break;
}
case 'inq-reply':{
    const x = state.contact.inquiries.find(y => sameId(y.id, id));
    if(!x) break;

    const replyEl = $('#inqReply');
    const statusEl = $('#inqStatus');
    const btn = a;   // the clicked button

    // Guard: don't send twice
    if(btn && btn.disabled) break;

    const t = (replyEl && replyEl.value || '').trim();
    if(!t){ toast('Write a reply first','warn'); break; }

    // Lock the button + textarea immediately
    if(btn){ btn.disabled = true; btn.textContent = 'Sending…'; }
    if(replyEl) replyEl.value = '';

    // Ensure thread is an array
    if(!Array.isArray(x.thread)) x.thread = [];

    // Push once
    x.thread.push({ from: 'admin', text: t, at: new Date().toISOString() });
    x.status = (statusEl && statusEl.value) || x.status;

    // Sync to backend (use the thread we just built)
    if(x._backendId && window.API && window.API.inquiries){
        window.API.inquiries.update(x._backendId, { status: x.status, thread: x.thread })
            .then(()=>console.log('[inquiry] ✅ Reply + status synced'))
            .catch(e=>console.warn('[inquiry] reply sync:', e.message));
    }

    log('replied to inquiry from ' + x.name, 'contact');
    toast('Reply sent');
    closeModal();
    rerender();
    break;
}
case 'inq-archive':{
    const x=state.contact.inquiries.find(y=>sameId(y.id,id));
    if(x && x._backendId && window.API && window.API.inquiries){
        window.API.inquiries.remove(x._backendId)
            .then(()=>console.log('[inquiry] ✅ Deleted from backend'))
            .catch(e=>console.warn('[inquiry] delete failed:', e.message));
    }
    state.contact.inquiries=state.contact.inquiries.filter(y=>!sameId(y.id,id));
    toast('Inquiry archived','warn');
    closeModal();
    rerender();
    break;
}
case 'media-upload':{
state.mediaImagesOnly = typeof state.mediaTarget === 'string' && state.mediaTarget.indexOf('mi_') === 0;
const upload=$('#mediaUpload');
upload.accept=state.mediaImagesOnly?'image/*':'image/*,video/*,.pdf';
upload.click();
break;
}
case 'media-view':window.__mf=Object.assign(window.__mf||{},{view:a.dataset.view,q:'',type:'all'});render();break;
case 'media-detail':{const mIdx=state.media.findIndex(x=>sameId(x.id,id));if(mIdx<0)break;const m=state.media[mIdx];openModal('<div class="modal-h"><h3>'+esc(m.name)+'</h3><div class="card-actions"><button class="mini" data-action="modal-close">'+ic('x')+'</button></div></div><div class="modal-b"><div class="grid g2"><div><img src="'+esc(m.url)+'" style="border-radius:14px;border:1px solid rgba(255,255,255,.15);object-fit:cover;max-height:260px;width:100%"></div><div style="min-width:0"><div class="field"><label>Alt Text</label><input class="inp" data-bind="media.'+mIdx+'.alt" value="'+esc(m.alt||'')+'"></div><div class="field"><label>Tags & Labels</label><input class="inp" data-bind="media.'+mIdx+'.tags" value="'+esc(m.tags||'')+'"></div><dl class="kv"><dt>Folder</dt><dd>'+esc(folderLabelFromKey(m.key))+'</dd><dt>Type / Size</dt><dd>'+esc(m.type)+' · '+esc(m.size)+'</dd><dt>Uploaded</dt><dd>'+fdate(m.at)+'</dd><dt>Direct URL</dt><dd style="word-break:break-all;font-size:10.5px">'+esc(m.url)+'</dd></dl><div class="toolbar" style="margin-top:12px"><button class="btn sm" data-action="copy-url" data-url="'+esc(m.url)+'">'+ic('link')+'Copy URL</button><button class="btn sm danger" data-action="media-trash" data-id="'+m.id+'">'+ic('trash')+'Move to Trash</button></div></div></div></div>',true);break;}
case 'copy-url':if(navigator.clipboard)navigator.clipboard.writeText(a.dataset.url);toast('URL copied');break;
case 'media-trash':{
    const i=state.media.findIndex(x=>sameId(x.id,id));
    if(i>-1){
        const mm=state.media[i];
        const trashedAt=new Date().toISOString();
        try {
            if(mm._backendId && !window.API?.media?.update){
                throw new Error('Backend media API unavailable');
            }
            if(mm._backendId){
                await window.API.media.update(mm._backendId,{trashed_at:trashedAt});
            }
        } catch(e) {
            toast('Unable to move file to trash: '+(e.message||'server error'),'err');
            break;
        }
        state.media.splice(i,1);
        mm._trashedAt = trashedAt;
        state.trash.push(mm);
        save();
        log('trashed '+mm.name,'media');
        closeModal();rerender();
    }
    break;
}
case 'trash-restore':{
    const i=state.trash.findIndex(x=>sameId(x.id,id));
    if(i>-1){
        const mm=state.trash[i];
        try {
            if(mm._backendId && !window.API?.media?.update){
                throw new Error('Backend media API unavailable');
            }
            if(mm._backendId){
                await window.API.media.update(mm._backendId,{trashed_at:null});
            }
        } catch(e) {
            toast('Unable to restore file: '+(e.message||'server error'),'err');
            break;
        }
        state.trash.splice(i,1);
        delete mm._trashedAt;
        state.media.push(mm);
        save();
    }
    rerender();
    break;
}
case 'trash-delete':{
    const victim = state.trash.find(x => sameId(x.id, id));
    if(!victim){toast('File not found in trash','warn');break;}
    if(!confirm('Permanently delete "'+(victim.name||'this file')+'"?\n\nThis removes it from R2 storage and cannot be undone.'))break;

    const backendId = victim._backendId;
    if(backendId){
        if(!window.API?.media?.remove){
            toast('Unable to delete file: backend media API unavailable.','err');
            break;
        }
        try {
            await window.API.media.remove(backendId);
        } catch(e) {
            toast('Server delete failed: '+e.message+'. File remains in trash.', 'err');
            break;
        }
    }

    state.trash = state.trash.filter(x => !sameId(x.id, id));
    save();
    toast('Deleted permanently','warn');
    rerender();
    break;
}
case 'notif-filter':{
    window.__nf = Object.assign({filter:'all', q:''}, window.__nf || {});
    window.__nf.filter = a.dataset.filter || 'all';
    render();
    break;
}
case 'notif-open':{
    const nid=a.dataset.id;
    const nlink=a.dataset.link||'';
    const n=state.notifications.find(x=>sameId(x.id,nid));
    if(n&&!n.read){
        n.read=true;
        state.notificationUnread=Math.max(0,(state.notificationUnread||1)-1);
        if(window.API?.notifications?.markRead){
            window.API.notifications.markRead(nid).catch(e=>console.warn('[notif] markRead:',e.message));
        }
    }
    const dd=document.getElementById('ddNotif');
    if(dd)dd.classList.remove('open');
    if(nlink){
        location.hash=nlink.startsWith('#')?nlink.slice(1):nlink;
    }
    render();
    break;
}
case 'notif-read':{
    const n=state.notifications.find(x=>sameId(x.id,id));
    if(n) n.read=true;
    state.notificationUnread = Math.max(0, (state.notificationUnread || 1) - 1);
    if(window.API?.notifications?.markRead){
        window.API.notifications.markRead(id).catch(e=>console.warn('[notif] markRead:',e.message));
    }
    rerender();
    break;
}
case 'notif-all-read':{
    state.notifications.forEach(n=>n.read=true);
    state.notificationUnread = 0;
    if(window.API?.notifications?.markAllRead){
        window.API.notifications.markAllRead().catch(e=>console.warn('[notif] markAllRead:',e.message));
    }
    rerender();
    break;
}
case 'notif-del':{
    const n = state.notifications.find(x => sameId(x.id, id));
    if (!n) break;

    // Optimistic local removal — instant UI feedback
    state.notifications = state.notifications.filter(x => !sameId(x.id, id));
    if (!n.read) state.notificationUnread = Math.max(0, (state.notificationUnread || 1) - 1);

    // Push to backend
    if (window.API?.notifications?.remove){
        window.API.notifications.remove(id)
            .then(()=>console.log('[notif] ✅ Deleted on backend'))
            .catch(e=>console.warn('[notif] ⚠️ Delete failed:', e.message));
    }

    rerender();
    break;
}

case 'course-manage':{
  const cid=a.dataset.id;
  if(!cid)break;
  state.academy.courseTab='lessons';
  window.__q=window.__q||{}; window.__q.seLessons='';
  window.__vf={q:''}; window.__df={q:''};
  const target='#/academy/courses/'+cid;
  if(location.hash===target)render();else location.hash=target;
  break;
}
case 'course-back':{
  state.academy.selectedCourseId=null;
  window.__q=window.__q||{}; window.__q.seLessons='';
  window.__vf={q:''}; window.__df={q:''};
  const target='#/academy/courses';
  if(location.hash===target)render();else location.hash=target;
  break;
}
case 'course-tab':{
  state.academy.courseTab=a.dataset.tab||'lessons';
  render();
  break;
}

case 'block-date':{const v=$('#blockDate').value;if(v){state.contact.calendar.blocked.push(v);rerender();}break;}
case 'unblock-date':state.contact.calendar.blocked.splice(+a.dataset.idx,1);rerender();break;
case 'add-cq':{const v=$('#cq').value.trim();if(v){state.contact.form.customFields=state.contact.form.customFields||[];state.contact.form.customFields.push({id:uid(),label:v,type:'text',required:false});rerender();}break;}
case 'backup-now':{
    // Save lastBackup timestamp BEFORE serializing so it's in the file
    state.settings.backup = state.settings.backup || {};
    state.settings.backup.lastBackup = new Date().toISOString();
    save();

    const file = 'orit-admin-settings-' + new Date().toISOString().slice(0,10) + '.json';
    dl(file, JSON.stringify(state, null, 2), 'application/json');

    log('admin settings backup downloaded', 'system');
    toast('Settings backup downloaded');
    render();
    break;
}

case 'backup-restore':{
    const inp = document.getElementById('restoreFile');
    if (inp) inp.click();
    break;
}

case 'snapshot-bookings':{
    const rows = [['Ref','Client','Email','Phone','Event','Date','Time','Services','Total','Status','Created']];
    (state.bookings||[]).forEach(b => rows.push([
        b.ref||'', b.client||'', b.email||'', b.phone||'',
        b.event||'', b.date||'', formatBookingTime(b.time),
        Array.isArray(b.services)?b.services.join(' | '):'',
        b.total||0, b.status||'', b.at||''
    ]));
    dl('bookings-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
    toast('Bookings exported');
    break;
}

case 'snapshot-registrations':{
    const rows = [['Ref','Student','Email','Phone','Age','Gender','Mode','Courses','Total','Status','Created']];
    (state.academy.registrations||[]).forEach(r => rows.push([
        r.ref||'', r.student||'', r.email||'', r.phone||'',
        r.age||'', r.gender||'', r.mode||'',
        Array.isArray(r.courses)?r.courses.join(' | '):r.courses||'',
        r.total||0, r.status||'', r.at||''
    ]));
    dl('registrations-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
    toast('Registrations exported');
    break;
}

case 'snapshot-students':{
    const rows = [['Name','Student ID','Email','Phone','Courses','Status','Expires']];
    (state.studentEnv.students||[]).forEach(s => rows.push([
        s.name||'', s.sid||'', s.email||'', s.phone||'',
        s.courses||'', s.status||'', s.expires||''
    ]));
    dl('students-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
    toast('Students exported');
    break;
}

case 'snapshot-inquiries':{
    const rows = [['Type','Name','Email','Phone','Subject','Message','Status','Starred','Created']];
    (state.contact.inquiries||[]).forEach(i => rows.push([
        i.type||'', i.name||'', i.email||'', i.phone||'',
        i.subject||'', (i.msg||'').replace(/\n/g,' '), i.status||'',
        i.starred?'yes':'no', i.at||''
    ]));
    dl('inquiries-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
    toast('Inquiries exported');
    break;
}

case 'snapshot-users':{
    const rows = [['Name','Email','Role','Status','Created']];
    (state.users||[]).forEach(u => rows.push([
        u.name||'', u.email||'', u.role||'', u.status||'', u.created_at||''
    ]));
    dl('admin-users-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
    toast('Admin users exported');
    break;
}

case 'snapshot-all':{
    // Trigger each download sequentially with a tiny gap so the browser
    // doesn't block multiple simultaneous downloads.
    const downloads = [
        () => {
            const rows = [['Ref','Client','Email','Phone','Event','Date','Time','Services','Total','Status','Created']];
            (state.bookings||[]).forEach(b => rows.push([b.ref||'',b.client||'',b.email||'',b.phone||'',b.event||'',b.date||'',formatBookingTime(b.time),Array.isArray(b.services)?b.services.join(' | '):'',b.total||0,b.status||'',b.at||'']));
            dl('bookings-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
        },
        () => {
            const rows = [['Ref','Student','Email','Phone','Age','Gender','Mode','Courses','Total','Status','Created']];
            (state.academy.registrations||[]).forEach(r => rows.push([r.ref||'',r.student||'',r.email||'',r.phone||'',r.age||'',r.gender||'',r.mode||'',Array.isArray(r.courses)?r.courses.join(' | '):r.courses||'',r.total||0,r.status||'',r.at||'']));
            dl('registrations-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
        },
        () => {
            const rows = [['Name','Student ID','Email','Phone','Courses','Status','Expires']];
            (state.studentEnv.students||[]).forEach(s => rows.push([s.name||'',s.sid||'',s.email||'',s.phone||'',s.courses||'',s.status||'',s.expires||'']));
            dl('students-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
        },
        () => {
            const rows = [['Type','Name','Email','Phone','Subject','Message','Status','Starred','Created']];
            (state.contact.inquiries||[]).forEach(i => rows.push([i.type||'',i.name||'',i.email||'',i.phone||'',i.subject||'',(i.msg||'').replace(/\n/g,' '),i.status||'',i.starred?'yes':'no',i.at||'']));
            dl('inquiries-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
        },
        () => {
            const rows = [['Name','Email','Role','Status','Created']];
            (state.users||[]).forEach(u => rows.push([u.name||'',u.email||'',u.role||'',u.status||'',u.created_at||'']));
            dl('admin-users-'+new Date().toISOString().slice(0,10)+'.csv', csv(rows), 'text/csv');
        },
    ];
    downloads.forEach((fn, i) => setTimeout(fn, i * 400));
    log('database snapshot exported', 'system');
    toast('Downloading 5 CSV files…');
    break;
}
case 'sitemap':dl('sitemap.xml','<?xml version="1.0"?>\n<urlset>'+state.settings.seo.pages.map(p=>'<url><loc>https://oritproduction.com'+esc(p.slug)+'</loc></url>').join('')+'</urlset>','application/xml');toast('sitemap.xml generated');break;
case 'export-bookings':dl('bookings.csv',csv([['Ref','Client','Phone','Event','Date','Time','Services','Total','Status'],...filterBookingsForReport(state.bookings).map(b=>[b.ref,b.client,b.phone,b.event,b.date,formatBookingTime(b.time),(b.services||[]).join(' | '),b.total,b.status])]),'text/csv');toast('Bookings exported');break;
case 'export-regs':{
    const filters = Object.assign({mode:'all', status:'all', q:'', sort:'newest'}, window.__rf || {});
    const regs = a.dataset.scope === 'filtered'
        ? state.academy.registrations.filter(r =>
            (filters.mode === 'all' || r.mode === filters.mode) &&
            (filters.status === 'all' || r.status === filters.status) &&
            (!filters.q || [r.student, r.ref, r.email, r.phone].join(' ').toLowerCase().includes(filters.q.toLowerCase()))
          )
        : state.academy.registrations;
    dl('registrations.csv', csv([
        ['Ref','Student','Email','Phone','Age','Gender','Mode','Courses','Total','Payment Proof','Status','Notes','Received'],
        ...regs.map(r => [
            r.ref, r.student, r.email, r.phone, r.age, r.gender, r.mode,
            Array.isArray(r.courses) ? r.courses.join(' | ') : r.courses,
            r.total, r.proof ? 'Uploaded' : 'Not provided',
            r.status, r.notes, r.at
        ])
    ]), 'text/csv');
    toast('Registrations exported');
    break;
}case 'footer-col-add':
    state.settings.footer = state.settings.footer || { copyrightMode:'auto', copyrightCustom:'', showBackToTop:false, columns:[] };
    state.settings.footer.columns = state.settings.footer.columns || [];
    state.settings.footer.columns.push({ title:'New Column', links:[] });
    rerender();
    break;
case 'footer-col-del':{
    const ci = +a.dataset.ci;
    state.settings.footer.columns.splice(ci, 1);
    rerender();
    break;
}
case 'footer-col-up': case 'footer-col-down':{
    const ci = +a.dataset.ci;
    const arr = state.settings.footer.columns;
    const j = a.dataset.action === 'footer-col-up' ? ci - 1 : ci + 1;
    if (j < 0 || j >= arr.length) break;
    [arr[ci], arr[j]] = [arr[j], arr[ci]];
    rerender();
    break;
}
case 'footer-link-add':{
    const ci = +a.dataset.ci;
    state.settings.footer.columns[ci].links.push({ label:'New Link', target:'home' });
    rerender();
    break;
}
case 'footer-link-del':{
    const ci = +a.dataset.ci, li = +a.dataset.li;
    state.settings.footer.columns[ci].links.splice(li, 1);
    rerender();
    break;
}
case 'footer-link-up': case 'footer-link-down':{
    const ci = +a.dataset.ci, li = +a.dataset.li;
    const arr = state.settings.footer.columns[ci].links;
    const j = a.dataset.action === 'footer-link-up' ? li - 1 : li + 1;
    if (j < 0 || j >= arr.length) break;
    [arr[li], arr[j]] = [arr[j], arr[li]];
    rerender();
    break;
}
case 'footer-save':{
    if (!window.API?.siteSettings?.updateFooter) { toast('Backend not ready','warn'); break; }
    window.API.siteSettings.updateFooter(state.settings.footer)
        .then(r=>{ if(r?.data?.footer) state.settings.footer = r.data.footer; save(); toast('Footer saved to client'); })
        .catch(e=>toast('Save failed: '+e.message,'err'));
    break;
}

case 'export-inq':dl('inquiries.csv',csv([['Name','Email','Subject','Service','Status','Received'],...state.contact.inquiries.map(x=>[x.name,x.email,x.subject,x.service,x.status,x.at])]),'text/csv');toast('Inquiries exported');break;
}
});
