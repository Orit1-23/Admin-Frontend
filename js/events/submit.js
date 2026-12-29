// js/events/submit.js - Central submit handler (data-form switch: login, entities, settings...)
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { $, $$, esc, getPath, setPath, sameId, toast, log, parseYouTube, ytThumb, policyMin, policyStrong, notify } from '../core/utils.js';
import { uid } from '../core/utils.js';
import { state, save } from '../core/state.js';
import { ENTITIES } from '../core/entities.js';
import { render } from '../core/router.js';
import { closeModal } from '../components/modal.js';
import { loadFromBackend, syncProofSettings, syncFooterSettings, syncFooterContactSettings, writeAboutStudio, toBackendPayload, backendSave } from '../core/sync.js';
import { openChangePass } from '../features/users.js';
import { getDocFileData } from '../features/academy.js';
import { loadPublishedAdminSettings } from '../core/admin-settings.js';
import { isAdminRole } from '../core/roles.js';
// (Add any form generators used in submit.js here, like entityFormHtml, etc.)

document.addEventListener('submit',async e=>{
const f=e.target;if(!f.matches('form[data-form]'))return;e.preventDefault();
const kind=f.dataset.form;
if(kind==='login'){
    const em=f.email.value.trim().toLowerCase();
    const pw=f.password.value;
    const btn=f.querySelector('button[type="submit"]');
    const errEl=$('#loginErr');
    if(errEl)errEl.textContent='';
    if(btn){btn.disabled=true;btn.textContent='Signing in…';}
    
    (async()=>{
        try{
            if(typeof window.API==='undefined'||!window.API){
                throw new Error('Authentication service is unavailable. Please try again later.');
            }

            const result = await window.API.login(em, pw);
            let verifiedUser;
            try {
                const me = await window.API.me();
                if (!me?.user || !isAdminRole(me.user.role)) {
                    throw new Error('Your account does not have an administrator role.');
                }
                verifiedUser = me.user;
            } catch (verificationError) {
                window.API.logout();
                if (errEl) {
                    errEl.textContent = verificationError.message === 'Your account does not have an administrator role.'
                        ? verificationError.message
                        : 'Could not verify your administrator account. Please try again.';
                }
                return;
            }

            const authedUser = {
                name: verifiedUser.full_name || verifiedUser.email || result.user.email,
                email: verifiedUser.email || result.user.email,
                role: verifiedUser.role,
                forceChange: verifiedUser.forceChange === true,
                passwordExpired: verifiedUser.passwordExpired === true
            };
            state.auth = authedUser;
            save();
            location.hash='#/dashboard';
            render();
            Promise.all([loadFromBackend(), loadPublishedAdminSettings()])
                .then(() => render())
                .catch(e => console.warn('[login] Background data refresh failed:', e.message));
            
            // Trigger the modal based on the flags
            if (authedUser.forceChange) {
                toast('Your administrator requires a password change before continuing.', 'warn');
                openChangePass(true);
            } else if (authedUser.passwordExpired) {
                toast('Your password has expired. Please set a new one.', 'warn');
                openChangePass(true);
            } else {
                toast('Welcome back 👋');
                startSessionTimer();
            }
        }catch(err){
            if(errEl)errEl.textContent=err.message||'Login failed.';
        }finally{
            if(btn){btn.disabled=false;btn.textContent='Sign In';}
        }
    })();
    return;
}
if(kind==='doc-save'){
    const docFileData = getDocFileData();
    const did = f.dataset.id;
    const item = did
        ? state.studentEnv.documents.find(x => sameId(x.id, did))
        : { id: uid(), downloads: 0 };
    if(!item){ console.log('[doc-save] item not found'); return; }
    const previousItem = did ? {...item} : null;

    item.title = f.title.value;
    item.course = f.course.value;
    item.lesson = f.lesson.value;
    item.desc = f.desc.value;
    item.status = f.status.value;
    item.source = f.docsource.value;

    if(item.source === 'upload'){
        if(!docFileData){ toast('Choose a file to upload (or switch to Link)','err'); return; }
        item.fileUrl = docFileData.url;
        item.fileName = docFileData.name;
    } else {
        const lk = (f.link.value || '').trim();
        if(!lk){ toast('Paste the file link (or switch to Upload)','err'); return; }
        item.fileUrl = lk;
        item.fileName = lk.split('/').pop() || lk;
    }
    item.file = item.fileName;
    if(!item.title){ toast('Document title is required','err'); return; }

    const isNew = !did;
    const canSync = window.API?.courseResources && !isNaN(Number(item.course));
    if(canSync){
        const payload = {
            course_id: Number(item.course),
            lesson_id: item.lesson ? Number(item.lesson) : null,
            title: item.title,
            description: item.desc || '',
            resource_type: 'document',
            content_url: item.fileUrl,
            file_size: docFileData?.size || null,
            is_published: item.status === 'published',
            is_downloadable: true,
            order: 0,
        };
        try {
            if(!isNew && item._backendId){
                await window.API.courseResources.update(item._backendId, payload);
            } else {
                const r = await window.API.courseResources.create(payload);
                const created = r?.data?.resource;
                if(!created?.id) throw new Error('The server did not return the saved document ID.');
                item._backendId = created.id;
            }
        } catch(e) {
            if(previousItem) Object.assign(item, previousItem);
            toast('Document save failed: '+e.message,'err');
            return;
        }
    } else if(window.API?.courseResources) {
        toast('Cannot publish this document: assign a valid course first.','err');
        return;
    }

    if(isNew) state.studentEnv.documents.unshift(item);
    log((did ? 'edited' : 'uploaded') + ' document "' + item.title + '"','academy');
    save();
    toast(canSync
        ? 'Document saved to the server'
        : 'Document saved locally only: backend unavailable.','warn');
    closeModal();
    render();
    return;
}
if(kind==='video-save'){
const vid=f.dataset.id;
const item=vid?state.studentEnv.videos.find(x=>sameId(x.id,vid)):{id:uid()};
if(!item)return;
item.title=f.title.value;item.titleAm=f.titleAm.value;item.course=f.course.value;item.lesson=f.lesson.value;item.desc=f.desc.value;item.descAm=f.descAm.value;item.duration=f.duration.value.trim();item.status=f.status.value;item.source=f.source.value;item.embed=f.embed.value;
const parsed=parseYouTube(f.embed.value);
const isDirect=/\.(mp4|webm|ogg)(\?|$)/i.test(f.embed.value.trim());
if(!item.title){toast('Video title is required','err');return;}
if(!parsed&&!isDirect){toast('Could not detect a YouTube video in the embed code / link','err');return;}
item.videoId=parsed;item.thumb=parsed?ytThumb(parsed):'';
if(!vid)state.studentEnv.videos.unshift(item);

// Push to backend (course_resources)
if(window.API && window.API.courseResources && !isNaN(item.course)){
        const payload = {
        course_id: Number(item.course),
        lesson_id: item.lesson ? Number(item.lesson) : null,
        title: item.title,
        description: item.desc || '',
        resource_type: 'video',
        youtube_video_id: parsed || null,
        content_url: parsed ? null : item.embed,
        thumbnail_url: item.thumb || null,
        duration: item.duration || null,
        order: 0,
        is_published: item.status === 'published',
    };
    if(vid && item._backendId){
        window.API.courseResources.update(item._backendId, payload)
            .then(()=>console.log('[video] ✅ Updated on backend'))
            .catch(e=>console.warn('[video] ⚠️ Update failed:', e.message));
    } else {
        window.API.courseResources.create(payload)
            .then(r=>{
                const created = r?.data?.resource;
                if(created?.id) item._backendId = created.id;
                console.log('[video] ✅ Created on backend:', created?.id);
            })
            .catch(e=>console.warn('[video] ⚠️ Create failed:', e.message));
    }
}

log((vid?'edited':'added')+' video "'+item.title+'"','academy');
toast('Video saved & '+(item.status==='published'?'published':'kept as draft'));
closeModal();render();return;
}
if(kind==='change-pass'){
const errEl=$('#cpErr');
const np=f.np.value;
const cur=f.cur.value;

if(!cur){if(errEl)errEl.textContent='Enter your current password.';return;}
if(np.length<policyMin()){if(errEl)errEl.textContent='New password must be at least '+policyMin()+' characters.';return;}
if(policyStrong()&&!(/[A-Z]/.test(np)&&/[a-z]/.test(np)&&/\d/.test(np)&&/[^A-Za-z0-9]/.test(np))){if(errEl)errEl.textContent='Must include upper, lower, number & symbol.';return;}
if(np!==f.cp.value){if(errEl)errEl.textContent='Passwords do not match.';return;}

const email = state.auth?.email;
if(!email){if(errEl)errEl.textContent='No session email.';return;}
if(!window.API || !window.API.users || !window.API.users.changeMyPassword){
    if(errEl)errEl.textContent='Backend unavailable.';
    return;
}

// 1. Verify current password by attempting a re-login
window.API.login(email, cur)
    .then(() => window.API.users.changeMyPassword(np))
    .then(() => {
        if (state.auth) state.auth.forceChange = false;
        save();

        log('changed own password','security');
        notify('system','Password updated for '+email);
        toast('Password updated ✓');
        closeModal();
        render();
    })
    .catch(err => {
        if(errEl) errEl.textContent = err.message || 'Password change failed.';
    });
return;
}
if(kind==='reset-pass'){
const u=state.users.find(x=>x.id===f.dataset.id);if(!u)return;
const np=f.np.value;
if(np.length<policyMin()){toast('Password must be at least '+policyMin()+' characters','err');return;}
if(!window.API || !window.API.users){
    toast('Backend unavailable', 'err');
    return;
}
const forceChange = f.force.checked;
 window.API.users.resetPassword(u.id, np, forceChange) 
        .then(() => {
            u.lastPassChange = new Date().toISOString();
            log('reset password for '+u.name,'security');
            notify('system','Password reset for '+u.email);
            toast('Password reset for '+u.name);
            closeModal();
            render();
        })
        .catch(e => toast(e.message || 'Reset failed', 'err'));
    return;
}
if(kind==='brand-logo'){
const title=f.elements.title.value.trim();
const image=f.elements.image.value.trim();
const category=f.elements.category.value;
if(!image||!category){toast('Choose a logo image and select a portfolio category.','err');return;}
if(f.dataset.id){
const logo=state.home.proof.logos.find(l=>String(l.id)===String(f.dataset.id));
if(!logo){toast('Logo could not be found','warn');return;}
Object.assign(logo,{title,image,category});
log('updated client logo'+(title?' "'+title+'"':''),'home');
save();closeModal();render();
syncProofSettings();
return;
}
state.home.proof.logos.push({id:uid(),title,image,category});
log('added client logo'+(title?' "'+title+'"':''),'home');
save();closeModal();render();
syncProofSettings();
return;
}
if(kind==='ts'){
const item=f.dataset.id?state.testimonials.find(x=>x.id===f.dataset.id):{id:uid()};
if(!item)return;
$$('input[name],textarea[name]',f).forEach(inp=>{if(inp.name)item[inp.name]=inp.value;});
if(!f.dataset.id)state.testimonials.unshift(item);
save();closeModal();render();syncProofSettings('Testimonials saved to client');return;
}
if(kind==='curated-work'){
const images=['image1','image2','image3'].map(name=>f.elements[name].value.trim()).filter(Boolean);
const category=f.elements.category.value;
if(!category||!f.elements.image1.value.trim()||!images.length){toast('Choose a category and add the first image.','err');return;}
const work=f.dataset.id
    ?state.home.curated.customWorks.find(item=>String(item.id)===String(f.dataset.id))
    :{id:uid(),images:[]};
if(!work){toast('Curated work could not be found.','warn');return;}
Object.assign(work,{
    clientName:f.elements.clientName.value.trim(),
    clientNameAm:f.elements.clientNameAm.value.trim(),
    category,
    images
});
if(!f.dataset.id){
    state.home.curated.customWorks.push(work);
    if(!state.home.curated.featuredWorkId)state.home.curated.featuredWorkId=work.id;
    log('added curated work','home');
}else log('updated curated work','home');
save();closeModal();render();syncProofSettings('Curated work saved to client');return;
}
if(kind==='settings'){
const path=f.dataset.path;
let target=getPath(state,path);
// Special case: settings.academy.access may not exist yet — bootstrap it
if(!target && path==='settings.academy.access'){
    state.settings=state.settings||{};
    state.settings.academy=state.settings.academy||{};
    state.settings.academy.access=state.settings.academy.access||{daysPerCourse:30};
    target=state.settings.academy.access;
}
if(!target)return;
$$('input[name],select[name],textarea[name]',f).forEach(inp=>{
const n=inp.name;if(!n)return;
if(inp.type==='checkbox')target[n]=inp.checked;
else if(inp.type==='number')target[n]=+inp.value;
else target[n]=inp.value;
});
log('updated '+path,'content');save();
if(path==='home.proof'){
syncProofSettings('Brand strip settings saved to client');
render();return;
}
if(path==='home.curated'){
syncProofSettings('Curated work settings saved to client');
render();return;
}
if(path==='home.aboutSnippet'){
syncProofSettings('Vision snippet saved to client');
render();return;
}
if(path==='home.hero'){
syncProofSettings('Home hero settings saved to client');
render();return;
}
if(path==='home.footer'){
syncFooterSettings('Footer brand saved to client');
render();return;
}
if(path==='home.footer.contact'){
syncFooterContactSettings(target);
render();return;
}
if(path==='contact.form'){
    if(!window.API?.siteSettings?.updateContactForm){
        toast('Contact form could not be published: backend API unavailable.','err');
        return;
    }
    window.API.siteSettings.updateContactForm(target)
        .then(r=>{
            if(r?.data?.form)Object.assign(target,r.data.form);
            save();
            toast('Contact form settings published to the site');
        })
        .catch(e=>toast('Contact form publish failed: '+e.message,'err'));
    render();return;
}
if(path==='navbar'||path==='settings.navigation'){
syncProofSettings('Navigation saved to client');
render();return;
}
if(path==='contact.studio'&&window.API&&window.API.siteSettings){
window.API.siteSettings.updateStudio(target)
    .then(r=>{if(r?.data?.studio)Object.assign(target,r.data.studio);save();toast('Saved');})
    .catch(()=>toast('Saved locally; server sync failed','warn'));
}
else if(path==='settings.social'&&window.API&&window.API.siteSettings){
    window.API.siteSettings.updateSocial({
        instagram: target.instagram || '',
        facebook:  target.facebook  || '',
        tiktok:    target.tiktok    || '',
        linkedin:  target.linkedin  || '',
        youtube:   target.youtube   || '',
        x:         target.x         || ''
    })
        .then(r=>{ if(r?.data?.social) Object.assign(target, r.data.social); save(); toast('Social links saved to client'); })
        .catch(()=>toast('Saved locally; server sync failed','warn'));
}
else if(path==='contact.direct'&&window.API&&window.API.siteSettings){
window.API.siteSettings.updateDirect(target)
    .then(r=>{if(r?.data?.direct)Object.assign(target,r.data.direct);save();toast('Saved');})
    .catch(()=>toast('Saved locally; server sync failed','warn'));
}
else if(path==='shop.comingSoon'&&window.API&&window.API.siteSettings){
    window.API.siteSettings.updateShopComingSoon(target)
        .then(r=>{if(r?.data?.shop)Object.assign(target,r.data.shop);save();toast('Coming Soon saved to client');})
        .catch(()=>toast('Saved locally; server sync failed','warn'));
}
else if(path==='rental.comingSoon'&&window.API&&window.API.siteSettings){
    window.API.siteSettings.updateRentalComingSoon(target)
        .then(r=>{if(r?.data?.rental)Object.assign(target,r.data.rental);save();toast('Rental Coming Soon saved to client');})
        .catch(()=>toast('Saved locally; server sync failed','warn'));
}
else if(path==='about.studio'){
    writeAboutStudio('Studio & Gear saved to client');
}
else if(path==='about.story'&&window.API&&window.API.siteSettings){
    window.API.siteSettings.updateAboutStory(target)
        .then(r=>{if(r?.data?.about)Object.assign(target,r.data.about);save();toast('Our Story saved to client');})
        .catch(()=>toast('Saved locally; server sync failed','warn'));
}
else if(path==='services.page'&&window.API&&window.API.siteSettings){
window.API.siteSettings.updateServicesPage(target)
    .then(r=>{if(r?.data?.services)Object.assign(target,r.data.services);save();toast('Saved to client settings');})
    .catch(()=>toast('Saved locally; server sync failed','warn'));
}else if(path==='services.form'&&window.API&&window.API.siteSettings){
window.API.siteSettings.updateServicesForm(target)
    .then(r=>{if(r?.data?.form)Object.assign(target,r.data.form);save();toast('Booking form saved to client');})
    .catch(()=>toast('Saved locally; server sync failed','warn'));
}else if(path==='academy.regForm'&&window.API&&window.API.siteSettings){
window.API.siteSettings.updateAcademyForm({
    fields: state.academy.regForm.fields,
    paymentAccounts: state.academy.regForm.paymentAccounts,
    paymentInstructions: target.paymentInstructions || '',
    successMessage: target.successMessage || ''
})
    .then(()=>{save();toast('Academy form saved to client');})
    .catch(()=>toast('Saved locally; server sync failed','warn'));
} else if(path==='settings.brand'&&window.API&&window.API.siteSettings){
    window.API.siteSettings.updateBrand({
        siteName: target.siteName || '',
        tagline: target.tagline || ''
    })
        .then(r=>{ if(r?.data?.brand) Object.assign(target, r.data.brand); save(); toast('Brand saved to client'); })
        .catch(()=>toast('Saved locally; server sync failed','warn'));
}
else if(path==='settings.security'&&window.API&&window.API.siteSettings&&window.API.siteSettings.updateSecurity){
    window.API.siteSettings.updateSecurity(target)
        .then(r=>{
            if(r?.data?.security)Object.assign(target,r.data.security);
            save();
            toast('Security policy saved to server');
        })
        .catch(e=>toast('Saved locally; server sync failed: '+e.message,'warn'));
}
else if(path==='settings.academy.access'&&window.API&&window.API.siteSettings){
    const days=Number(target.daysPerCourse)||30;
    target.daysPerCourse=days;
    window.API.siteSettings.updateAcademyAccess({daysPerCourse:days})
        .then(r=>{
            if(r?.data?.access)Object.assign(target,r.data.access);
            save();toast('Default access period saved');
        })
        .catch(()=>toast('Saved locally; server sync failed','warn'));
}

else if(path==='settings.footer'&&window.API&&window.API.siteSettings){
    window.API.siteSettings.updateFooter(target)
        .then(r=>{
            if(r?.data?.footer) Object.assign(target, r.data.footer);
            save();
            toast('Footer saved to client');
        })
        .catch(e=>toast('Save failed: '+e.message,'err'));
}

else if(path==='settings.terms'&&window.API&&window.API.siteSettings&&window.API.siteSettings.updateTerms){
    window.API.siteSettings.updateTerms(target)
        .then(r=>{
            if(r?.data?.terms) Object.assign(target, r.data.terms);
            save();
            toast('Terms & Service saved to client');
        })
        .catch(e=>toast('Save failed: '+e.message,'err'));
}else toast('Saved');
render();return;
}

if(kind==='entity'){
    const key=f.dataset.entity,cfg=ENTITIES[key],arr=getPath(state,cfg.path);
    const previousEmailTemplates = key === 'emailTemplates' ? arr.map(template=>({...template})) : null;
    const item=f.dataset.id?arr.find(x=>sameId(x.id,f.dataset.id)):{id:uid()};
    if(!item)return;

        // SPECIAL: seStudents uses a checkbox group for courses
    if (key === 'seStudents') {
        const checked = $$('input[name="course_pick"]:checked', f).map(i => i.value);
        item.courses = checked.join(', ');
    }

     $$('input[name],select[name],textarea[name]',f).forEach(inp=>{
        const n=inp.name;if(!n)return;
        if (n === 'course_pick') return;  
        if(inp.type==='checkbox')item[n]=inp.checked;
        else if(inp.type==='number')item[n]=+inp.value;
        else item[n]=inp.value;
    });
    if(key==='projects' && typeof item.gallery==='string'){
        const _lines=item.gallery.split(/[\n,]+/).map(s=>s.trim()).filter(Boolean);
        item.gallery=_lines.join('\n');
        const _bad=_lines.filter(u=>!/^(https?:\/\/|\/\/|\/)/i.test(u)&&!/^data:image\//i.test(u));
        if(_bad.length){toast(_bad.length+' gallery line(s) may not be valid image URLs. Saved anyway.','warn');}
    }
    const isNew = !f.dataset.id;
    if(isNew){arr.unshift(item);log('added '+cfg.singular.toLowerCase(),key);}else log('edited '+cfg.singular.toLowerCase(),key);
    if (key === 'packages') {
        arr.forEach((pkg, index) => { pkg.display_order = index; });
    }

    if(key==='emailTemplates'){
        if(!window.API?.siteSettings?.updateEmailTemplates){
            arr.splice(0,arr.length,...previousEmailTemplates);
            toast('Email templates could not be saved: backend API unavailable.','err');
            return;
        }
        window.API.siteSettings.updateEmailTemplates(arr)
            .then(r=>{
                if(Array.isArray(r?.data?.emails))state.settings.emails=r.data.emails;
                save();
                closeModal();
                render();
                toast('Email templates saved to the backend');
            })
            .catch(e=>{
                arr.splice(0,arr.length,...previousEmailTemplates);
                save();
                render();
                toast('Email template save failed: '+e.message,'err');
            });
        return;
    }

    if(key==='coreServices'){
        if(!window.API?.services){
            toast('Service could not be saved: backend API unavailable.','err');
            return;
        }
        (async()=>{
            try{
                const payload=toBackendPayload(key,item);
                if(isNew){
                    const r=await window.API.services.create(payload);
                    const created=r?.data?.service||r?.data?.item||r?.data;
                    if(!created?.id)throw new Error('The server did not return the saved service ID.');
                    item._backendId=created.id;
                }else{
                    const targetId=item._backendId||f.dataset.id;
                    if(!targetId||isNaN(Number(targetId)))throw new Error('Missing backend service ID. Reload and try again.');
                    await window.API.services.update(targetId,payload);
                }
                save();
                closeModal();
                render();
                toast('Service saved to the backend');
            }catch(err){
                toast('Service save failed: '+err.message,'err');
            }
        })();
        return;
    }

    // Announcements: push to backend
            // --- FIXED BACKEND SYNC BLOCK ---
            // Students: push full update to backend
        // Students: push create OR update to backend
    if (key === 'seStudents' && window.API) {
        if (isNew) {
            // CREATE new student
            const payload = {
                full_name: item.name,
                email: item.email,
                phone: item.phone,
                mode: item.mode || 'classroom',
                course_ids: item.courses,
                expires_at: item.expires || undefined,
            };
            console.log('[student] Creating new student:', payload);
                    window.API.students.create(payload)
            .then((r) => {
                const created = r?.data?.student;
                if (created?.id) {
                    item._backendId = created.id;
                    item.sid = 'OP-' + String(created.id).padStart(4, '0');
                }
                // Pull backend-computed expires_at into the local item so the
                // row shows the real expiry immediately, not "NO LIMIT".
                if (created?.expires_at) {
                    item.expires = String(created.expires_at).slice(0, 10);
                }
                console.log('[student] ✅ Created on backend:', created?.id, '| expires:', item.expires || 'none');
                save();
                render();
            })
                .catch((e) => console.warn('[student] ⚠️ Create failed:', e.message));
        } else if (item._backendId) {
            // UPDATE existing student
            const dbStatus = item.status === 'Active' ? 'approved'
                           : item.status === 'Blocked' ? 'blocked'
                           : item.status === 'Expired' ? 'expired'
                           : 'approved';
                        const expiresInput = f.querySelector('input[name="expires"]');
            const expiresTouched = expiresInput && expiresInput.dataset.touched === '1';
            const payload = {
                full_name: item.name,
                phone: item.phone,
                status: dbStatus,
                course_ids: item.courses,
                // Only send a date if the admin actually edited the field
                expires_at: expiresTouched ? item.expires : undefined,
                expires_at_touched: expiresTouched,
            };
            console.log('[student] Sending full update:', payload);
            window.API.students.update(item._backendId, payload)
                .then((r) => console.log('[student] ✅ Full edit synced to backend:', r))
                .catch((e) => console.warn('[student] ⚠️ Edit sync failed:', e.message));
        } else {
            console.warn('[student] ⚠️ Cannot sync — missing _backendId');
        }
    }

        
              // Lessons: push create/update to course_resources
    else if (key === 'seLessons' && window.API && window.API.courseResources) {
    if (!item.course || isNaN(Number(item.course))) {
        console.warn('[lesson] ⚠️ Cannot sync — invalid course id:', item.course);
        toast('Saved locally. Assign a valid course to sync this lesson to the server.', 'warn');
    } else {
            const payload = {
                course_id: Number(item.course),
                title: item.title,
                description: item.desc || '',
                resource_type: 'lesson',
                content_url: item.file || null,
                order: 0,
                is_published: item.status === 'published',
            };
            console.log('[lesson] Sending to backend:', isNew ? 'CREATE' : 'UPDATE', payload);

            if (isNew) {
                window.API.courseResources.create(payload)
                    .then((r) => {
                        const created = r?.data?.resource;
                        if (created?.id) item._backendId = created.id;
                        console.log('[lesson] ✅ Created on backend:', created?.id);
                        save();
                        render();
                    })
                    .catch((e) => console.warn('[lesson] ⚠️ Create failed:', e.message));
            } else if (item._backendId) {
                window.API.courseResources.update(item._backendId, payload)
                    .then(() => console.log('[lesson] ✅ Updated on backend'))
                    .catch((e) => console.warn('[lesson] ⚠️ Update failed:', e.message));
            } else {
                console.warn('[lesson] ⚠️ Cannot sync — missing _backendId');
            }
        }
    }
    

        else if (key === 'seAnnouncements' && window.API) {
        const publishAtIso = item.publishAt
            ? new Date(item.publishAt).toISOString()
            : new Date().toISOString();
        const payload = {
            title: item.title,
            body: item.body,
            type: item.type || 'update',
            is_published: item.published !== false,
            published_at: publishAtIso,
        };
        console.log('[announcement] Sending to backend:', isNew ? 'CREATE' : 'UPDATE', payload);

        if (isNew) {
            window.API.announcements.create(payload)
                .then((r) => {
                    const created = r?.data?.announcement;
                    if (created?.id) item._backendId = created.id;
                    console.log('[announcement] ✅ Created on backend:', created?.id);
                    save();
                    render();
                })
                .catch((e) => console.warn('[announcement] ⚠️ Create failed:', e.message));
        } else if (item._backendId) {
            window.API.announcements.update(item._backendId, payload)
                .then(() => console.log('[announcement] ✅ Updated on backend'))
                .catch((e) => console.warn('[announcement] ⚠️ Update failed:', e.message));
        } else {
            console.warn('[announcement] ⚠️ Cannot sync — missing _backendId');
        }
                // Close the modal as soon as save completes (local state is already updated above).
                        save();toast('Saved');closeModal();render();
                     } else if (key === 'valueCards' && window.API?.siteSettings?.updateAboutStory) {
        window.API.siteSettings.updateAboutStory({ valueCards: arr })
        .then(() => console.log('[valueCards] ✅ synced'))
        .catch(e => console.warn('[valueCards] sync failed:', e.message));
    save();toast('Saved');closeModal();render();
    } else if (key === 'projects' && window.API?.siteSettings?.updatePortfolioProjects) {
        const _editedItem=item;
        const _wasNew=isNew;
        window.API.siteSettings.getPortfolioProjects()
            .then(r=>{
                const fresh=Array.isArray(r?.data?.projects)?r.data.projects:[];
                const idx=fresh.findIndex(x=>String(x.id)===String(_editedItem.id));
                if(idx>-1){ fresh[idx]=_editedItem; }
                else if(_wasNew){ fresh.push(_editedItem); }
                // If not new and not found: another admin deleted it — don't resurrect.
                return window.API.siteSettings.updatePortfolioProjects(fresh);
            })
            .then(()=>console.log('[projects] ✅ merged save'))
            .catch(e=>console.warn('[projects] sync failed:', e.message));
        save();toast('Saved');closeModal();render();
    } else if (key === 'pcategories' && window.API?.siteSettings?.updatePortfolioCategories) {
        window.API.siteSettings.updatePortfolioCategories(arr)
        .then(() => console.log('[pcategories] ✅ synced'))
        .catch(e => console.warn('[pcategories] sync failed:', e.message));
    save();toast('Saved');closeModal();render();
} else if (key === 'gear') {
    writeAboutStudio();
    save();toast('Saved');closeModal();render();
} else if (key === 'team' && window.API?.siteSettings?.updateAboutStory) {
    window.API.siteSettings.updateAboutStory({ team: arr })
        .then(() => console.log('[team] ✅ synced'))
        .catch(e => console.warn('[team] sync failed:', e.message));
    save();toast('Saved');closeModal();render();
        } else if ((key === 'packageTypes' || key === 'courseCats') && window.API) {
        const resourceKey = key === 'packageTypes' ? 'packageTypes' : 'courseCategories';
        (async () => {
            try {
                const payload = toBackendPayload(key, item);
                if (isNew) {
                    const r = await window.API[resourceKey].create(payload);
                    const created = r?.data?.type || r?.data?.category || r?.data?.item || r?.data;
                    if (created?.id) {
                        item._backendId = created.id;
                    } else {
                        console.warn('[entity-save] no ID returned for', key, r);
                        toast('Saved locally, but the server did not confirm the ID. Reload before editing.', 'warn');
                    }
                } else {
                    const targetId = item._backendId || f.dataset.id;
                    if (targetId && !isNaN(Number(targetId))) {
                        await window.API[resourceKey].update(targetId, payload);
                    } else {
                        console.warn('[entity-save] skipped update — no numeric ID for', key, item);
                        toast('Could not save to server: missing backend ID. Reload the page and try again.', 'warn');
                    }
                }
                save();
            } catch (e) {
                console.warn('[entity-save]', key, e.message);
                toast('Save failed: ' + e.message, 'err');
            }
        })();
        save();toast('Saved');closeModal();render();
} else if (key === 'rentalItems' && window.API?.siteSettings?.updateRentalItems) {
        window.API.siteSettings.updateRentalItems(arr)
            .then(() => console.log('[rentalItems] ✅ synced'))
            .catch(e => console.warn('[rentalItems] sync failed:', e.message));
        save();toast('Saved');closeModal();render();
    } else if (key === 'products' && window.API?.siteSettings?.updateShopProducts) {
        window.API.siteSettings.updateShopProducts(arr)
            .then(() => console.log('[products] ✅ synced'))
            .catch(e => console.warn('[products] sync failed:', e.message));
        save();toast('Saved');closeModal();render();
    } else if (key === 'eventTypes' && window.API?.siteSettings?.updateEventTypes) {
        window.API.siteSettings.updateEventTypes(arr)
            .then(() => console.log('[eventTypes] ✅ synced'))
            .catch(e => console.warn('[eventTypes] sync failed:', e.message));
        save();toast('Saved');closeModal();render();
    } else if (key === 'faqs' && window.API?.siteSettings?.updateFaqs) {
        save();
        window.API.siteSettings.updateFaqs(arr)
            .then(() => {
                toast('FAQ saved to client');
                closeModal();
                render();
            })
            .catch(e => {
                console.warn('[faqs] save sync failed:', e.message);
                toast('FAQ save failed: ' + e.message, 'err');
            });
} else if (key === 'adminUsers' && window.API && window.API.users) {
        const uid = f.dataset.id;
        const isNewAdmin = !uid;

        if (isNewAdmin) {
            if (!item.password || item.password.length < 8) {
                toast('Password must be at least 8 characters', 'err');
                return;
            }
            const payload = {
                email: item.email,
                password: item.password,
                full_name: item.name,
                phone: item.phone || null,
                role: item.role || 'viewer',
            };
            console.log('[admin] creating user:', payload.email);
            window.API.users.create(payload)
                .then(r => {
                    const created = r?.data?.user;
                    if (created?.id) {
                        item.id = created.id;
                        item._backendId = created.id;
                        item.status = created.status;
                        item.created_at = created.created_at;
                    }
                    save();
                    closeModal();
                    render();
                    toast('Admin created');
                })
                .catch(e => { toast(e.message || 'Create failed', 'err'); console.warn('[admin]', e.message); });
            return;
        }

        // Edit existing
        const payload = {
            full_name: item.name,
            email: item.email,
            phone: item.phone || null,
            role: item.role,
            status: item.status,
        };
        console.log('[admin] updating:', item._backendId, payload);
        window.API.users.update(item._backendId, payload)
            .then(() => {
                if (item.password && item.password.length >= 8) {
                    return window.API.users.resetPassword(item._backendId, item.password);
                }
            })
            .then(() => {
                save();
                closeModal();
                render();
                toast('Admin updated');
            })
            .catch(e => { toast(e.message || 'Update failed', 'err'); console.warn('[admin]', e.message); });
        return;
   } else {
        backendSave(key, item, isNew, f.dataset.id);
        save();toast('Saved');closeModal();render();
        if(key==='navItems')syncProofSettings('Navigation saved to client');
        if(key==='footerLinks'||key==='legalLinks')syncFooterSettings('Footer links saved to client');
    }
    return;
}
});
