// js/core/sync.js - Backend sync layer: backendSave/Delete/StatusChange, sync*Settings, loadNotifications, loadFromBackend
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { state, save} from './state.js';
import { toast, sameId, uid, ytThumb } from './utils.js';
import { render } from './router.js';
/* ============================================================
   BACKEND SYNC LAYER
   Silently syncs to backend without changing any UI.
   ============================================================ */
const BACKEND = !!window.API;

// Map admin entity keys → backend resource names
const BACKEND_RES = {
    coreServices: 'services',
    packages:     'packages',
    courses:      'courses',
    projects:     'portfolio',
    seStudents:   'students',
    seLessons:    'courseResources',
    courseCats:   'courseCategories', 
    packageTypes: 'packageTypes',
};

// Extract backend-relevant fields from an admin entity
export function toBackendPayload(key, item) {
        if (key === 'coreServices') return {
        name: item.name,
            name_am: item.nameAm || null,
        description: item.short,
            description_am: item.shortAm || null,
        icon: item.icon,
        base_price: item.price ? Number(String(item.price).replace(/[^0-9.]/g,'')) || 0 : 0,
            price_am: item.priceAm || null,
        estimated_duration: item.estimatedDuration || null,
            features: item.features || null,
            features_am: item.featuresAm || null,
        is_active: true
    };
    if (key === 'courses') return {
    title: item.name,
    description: item.desc,
    featured_image: item.img,
    category: (state.academy.categories.find(c => sameId(c.id, item.cat)) || {}).name || 'Photography',
    price: Number(item.priceClass) || 0,
    duration: item.duration,
    level: (item.level || 'beginner').toLowerCase().includes('advanced') ? 'advanced'
          : (item.level || '').toLowerCase().includes('intermediate') ? 'intermediate' : 'beginner',
    is_published: item.status === 'published'
};
if (key === 'packages') return {
    name: item.name,
    description: item.desc,
    price: Number(String(item.price || '').replace(/[^0-9.]/g, '')) || 0,
    duration: item.duration,
    includes: String(item.features || '')
        .split(/[\n,]+/)
        .map(s => s.trim())
        .filter(Boolean),
    is_active: item.visible !== false,
    is_popular: !!item.popular,
    display_order: Number(item.display_order) || 0
};
    

    if (key === 'courseCats') return {
        name: item.name,
        name_am: item.nameAm || null,
    };

    if (key === 'packageTypes') return {
    name: item.name,
    name_am: item.nameAm || null,
    };

    return item;
}

// Push a create/update to backend (fire and forget)
export async function backendSave(key, item, isNew, oldId) {
    if (!BACKEND) return;
    const resource = BACKEND_RES[key];
    if (!resource) return;
    try {
        const payload = toBackendPayload(key, item);
                if (isNew) {
            const r = await window.API[resource].create(payload);
            const created = r?.data?.service
              || r?.data?.package
              || r?.data?.course
              || r?.data?.item
              || r?.data?.category 
              || r?.data?.type
              || r?.data;
            if (created?.id) {
                item._backendId = created.id;
                if (key === 'packages') await syncPackageOrder(state.services.packages || []);
            } else {
                console.warn('[backendSave] ⚠️ Create succeeded but no ID returned:', key, r);
                toast('Saved locally, but the server did not confirm the ID. Reload before editing.', 'warn');
            }

        } else {
            const targetId = item._backendId || oldId;
            if (targetId && !isNaN(Number(targetId))) {
                await window.API[resource].update(targetId, payload);
            } else {
                console.warn('[backendSave] ⚠️ Skipped update — no numeric backend ID for', key, item);
                toast('Could not save to server: missing backend ID. Reload the page and try again.', 'warn');
            }
        }
    } catch (e) { console.warn('[backendSave]', key, e.message); }
}

export async function syncPackageOrder(packages) {
    packages.forEach((item, index) => {
        item.display_order = index;
    });
    save();
    if (!window.API?.packages?.update) return;
    const unsynced = packages.filter(item => !item._backendId || isNaN(Number(item._backendId)));
    if (unsynced.length) {
        console.warn('[packages] Could not sync order for item(s) without backend IDs:', unsynced.map(item => item.id));
    }
    await Promise.all(packages
        .filter(item => item._backendId && !isNaN(Number(item._backendId)))
        .map(item => window.API.packages.update(item._backendId, { display_order: item.display_order })));
}

// Push a delete to backend (fire and forget)
export async function backendDelete(key, item) {
    if (!BACKEND || !item) return;
    const resource = BACKEND_RES[key];
    if (!resource) {
        console.warn('[backendDelete] No BACKEND_RES mapping for', key);
        return;
    }
    const id = item._backendId || item.id;
    if (!id || isNaN(id)) {
        console.warn('[backendDelete] Missing or invalid _backendId for', key, item);
        return;
    }
        try { 
        await window.API[resource].remove(id); 
        console.log(`[backendDelete] ✅ Deleted ${key} ID ${id} from backend`);
    } catch (e) { 
        if (e.status === 404) {
            console.log(`[backendDelete] ℹ️ ${key} ID ${id} already gone from backend — removing local copy`);
        } else {
            console.warn('[backendDelete] ⚠️ Delete failed:', key, e.message); 
        }
    }
}

// Push a booking / enrollment status change
async function backendStatusChange(kind, adminId, newStatus) {
    if (!BACKEND || !adminId) return;
    try {
        if (kind === 'booking')    await window.API.bookings.updateStatus(adminId, newStatus);
        if (kind === 'enrollment') await window.API.enrollments.updateStatus(adminId, newStatus);
    } catch (e) { console.warn('[backendStatus]', kind, e.message); }
}
let __contactStudioWriteQueue = Promise.resolve();
export function syncStudioSettings(options = {}){
    if(!window.API?.siteSettings?.updateStudio) return;
    __contactStudioWriteQueue = __contactStudioWriteQueue.then(async ()=>{
        try{
            const payload = { ...state.contact.studio };
            // Normalize map: strip iframe wrapper if present, store raw URL only
            if(payload.map){
                const m = String(payload.map).match(/src\s*=\s*["']([^"']+)["']/i);
                if(m) payload.map = m[1];
                payload.map = String(payload.map).trim();
            }
            const r = await window.API.siteSettings.updateStudio(payload);
            if(r?.data?.studio){
                Object.assign(state.contact.studio, r.data.studio);
                save();
            }
        }catch(e){
            console.warn('[studio] sync failed:', e.message);
            if(options.errorMessage) toast(options.errorMessage + ' ' + e.message,'err');
        }
    }).catch(()=>{});
    return __contactStudioWriteQueue;
}
let __studioWriteQueue=Promise.resolve();
export function writeAboutStudio(successMessage){
    __studioWriteQueue=__studioWriteQueue.then(async()=>{
        if(!window.API?.siteSettings?.updateAboutStudio)return;
        try{
            const r=await window.API.siteSettings.updateAboutStudio(state.about.studio);
            if(r?.data?.about)Object.assign(state.about.studio,r.data.about);
            save();
            if(successMessage)toast(successMessage);
        }catch(e){
            console.warn('[about.studio] save failed:',e.message);
            toast('Studio & Gear save failed: '+e.message,'warn');
        }
    }).catch(()=>{});
    return __studioWriteQueue;
}

export async function loadNotifications() {
    if (!window.API || !window.API.notifications) return;
    try {
        const res = await window.API.notifications.list();
        const items = res?.data?.items || [];
        state.notifications = items.map(n => ({
            id: n.id,
            _backendId: n.id,
            type: n.type,
            msg: n.message || n.title || '',
            title: n.title,
            link: n.link || null,
            read: !!n.is_read,
            at: n.created_at,
        }));
        state.notificationUnread = res?.data?.unread || 0;
        console.log('[notifications] loaded:', items.length, 'items,', state.notificationUnread, 'unread');
    } catch (e) {
        console.warn('[notifications] load failed:', e.message);
    }
}
export function syncProofSettings(successMessage='Brand logos saved to client'){
    state.home.proof.testimonials=state.testimonials;
    state.home.proof.heading=state.home.proof.heading||'Trusted by premium brands';
    state.home.proof.headingAm=state.home.proof.headingAm||'በታዋቂ ብራንዶች የታመነ';
    state.home.proof.navbar={
        items:(state.navbar.items||[]).map(item=>({
            id:String(item.id||uid()),
            label:item.label||'',
            labelAm:item.labelAm||'',
            page:item.page||'home'
        })),
        loginToggle:state.navbar.loginToggle!==false,
        loginReg:state.settings.navigation.loginReg!==false,
        bookNowLabel:state.navbar.bookNowLabel||'Book Now',
        bookNowLabelAm:state.navbar.bookNowLabelAm||'አሁን ይመዝገቡ',
        bookNowTarget:state.navbar.bookNowTarget||'services',
        mobileStyle:state.settings.navigation.mobileStyle==='fullscreen'?'fullscreen':'drawer'
    };
    state.home.proof.hero={
        outlineWord:state.home.hero.outlineWord||'ORIT',
        solidWord:state.home.hero.solidWord||'PRODUCTION',
        bookNowLabel:state.home.hero.bookNowLabel||'Book Now',
        bookNowLabelAm:state.home.hero.bookNowLabelAm||'ተመዝገብ',
        bookNowTarget:state.home.hero.bookNowTarget||'services',
        bookNowTargetAm:state.home.hero.bookNowTargetAm||'',
        viewPortfolioLabel:state.home.hero.viewPortfolioLabel||'View Portfolio',
        viewPortfolioLabelAm:state.home.hero.viewPortfolioLabelAm||'',
        viewPortfolioTarget:state.home.hero.viewPortfolioTarget||'portfolio',
        viewPortfolioTargetAm:state.home.hero.viewPortfolioTargetAm||''
    };
    state.home.proof.aboutSnippet={
        image:state.home.aboutSnippet.image||'',
        heading:state.home.aboutSnippet.heading||'',
        headingAm:state.home.aboutSnippet.headingAm||'',
        bio:state.home.aboutSnippet.bio||'',
        bioAm:state.home.aboutSnippet.bioAm||'',
        ctaLabel:state.home.aboutSnippet.ctaLabel||'',
        ctaLabelAm:state.home.aboutSnippet.ctaLabelAm||'',
        ctaTarget:state.home.aboutSnippet.ctaTarget||'about',
        ctaTargetAm:state.home.aboutSnippet.ctaTargetAm||'',
        tiltEffect:state.home.aboutSnippet.tiltEffect!==false
    };
    const _projectWorks = state.home.curated.projectIds.map(id=>{
        const project=state.portfolio.projects.find(p=>String(p.id)===String(id));
        return project?{id:String(project.id),source:'project',clientName:project.title||'',clientNameAm:project.titleAm||'',category:project.cat||'',year:project.year||'',images:[state.home.curated.overrides[project.id]||project.cover].filter(Boolean)}:null;
    }).filter(Boolean);
    const _customWorks = state.home.curated.customWorks.map(work=>({...work,source:'custom'}));
    const _allWorks = [..._projectWorks,..._customWorks];
    const _preferredFeaturedId = String(state.home.curated.featuredWorkId || '');
    const _derivedFeaturedId = _allWorks.some(work=>String(work.id)===_preferredFeaturedId)
        ? _preferredFeaturedId
        : (_allWorks.length ? String(_allWorks[0].id) : '');
    state.home.curated.featuredWorkId = _derivedFeaturedId;
    state.home.proof.curated={
        managed:true,
        title:state.home.curated.title||'',
        titleAm:state.home.curated.titleAm||'',
        subtitle:state.home.curated.subtitle||'',
        subtitleAm:state.home.curated.subtitleAm||'',
        ctaLabel:state.home.curated.ctaLabel||'',
        ctaLabelAm:state.home.curated.ctaLabelAm||'',
        ctaTarget:state.home.curated.ctaTarget||'portfolio',
        ctaTargetAm:state.home.curated.ctaTargetAm||'',
        layout:state.home.curated.layout,
        fit:state.home.curated.fit,
        showCaptions:state.home.curated.showCaptions,
        showCats:state.home.curated.showCats,
        featuredWorkId:_derivedFeaturedId,
        works:_allWorks
    };
    save();
    render();
    if(!window.API?.siteSettings?.updateProof){
        toast('Saved locally; client sync is unavailable','warn');
        return;
    }
    window.API.siteSettings.updateProof(state.home.proof)
        .then(r=>{
            if(r?.data?.proof)state.home.proof=Object.assign(state.home.proof,r.data.proof);
            save();
            toast(successMessage);
        })
        .catch(e=>{
            console.error('[proof settings] sync failed:',e.message);
            toast('Saved locally; client sync failed: '+e.message,'warn');
        });
}
export function syncFooterSettings(successMessage='Footer saved to client'){
    const footer=state.home.footer||{};
    const navLinks=Array.isArray(footer.navLinks)?footer.navLinks:[];
    const legalLinks=Array.isArray(footer.legal)?footer.legal:[];
    const payload={
        copyrightMode:'custom',
        copyrightCustom:footer.copyright||'',
        blurb:footer.blurb||'',
        blurbAm:footer.blurbAm||'',
        navLinks:navLinks.map(link=>({
            id:String(link.id||uid()),
            label:link.label||'',
            labelAm:link.labelAm||'',
            page:link.page||'home'
        })),
        legalLinks:legalLinks.map(link=>({
            id:String(link.id||uid()),
            label:link.label||'',
            labelAm:link.labelAm||''
        }))
    };
    save();
    if(!window.API?.siteSettings?.updateFooter){
        toast('Saved locally; client sync is unavailable','warn');
        return;
    }
    window.API.siteSettings.updateFooter(payload)
        .then(r=>{
            if(r?.data?.footer)state.settings.footer=Object.assign(state.settings.footer||{},r.data.footer);
            save();
            toast(successMessage);
        })
        .catch(e=>{
            console.error('[footer settings] sync failed:',e.message);
            toast('Saved locally; client sync failed: '+e.message,'warn');
        });
}
export function syncFooterContactSettings(target){
    const direct=Object.assign({},state.contact.direct||{},{
        phone:target.phone||'',
        email:target.email||''
    });
    const studio=Object.assign({},state.contact.studio||{},{
        address:target.address||''
    });
    (async()=>{
        const failures=[];
        if(window.API?.siteSettings?.updateStudio){
            try{
                const result=await window.API.siteSettings.updateStudio(studio);
                state.contact.studio=Object.assign(studio,result?.data?.studio||{});
            }catch(e){
                console.error('[footer contact] address sync failed:',e.message);
                failures.push('address');
            }
        }else{
            failures.push('address');
        }

        if(window.API?.siteSettings?.updateDirect){
            try{
                const result=await window.API.siteSettings.updateDirect(direct);
                state.contact.direct=Object.assign(direct,result?.data?.direct||{});
            }catch(e){
                console.error('[footer contact] phone/email sync failed:',e.message);
                failures.push('phone/email');
            }
        }else{
            failures.push('phone/email');
        }

        state.home.footer.contact=Object.assign(state.home.footer.contact||{},{
            phone:state.contact.direct?.phone||direct.phone,
            email:state.contact.direct?.email||direct.email,
            address:state.contact.studio?.address||studio.address
        });
        save();
        if(failures.length){
            toast('Saved locally; client sync failed for '+failures.join(' and '),'warn');
        }else{
            toast('Footer phone, email, and address saved to client');
        }
    })();
}
// Sync academy form (fields + payment accounts) to backend
let __academySyncTimer = null;
export function syncAcademyForm(immediate = false) {
    if (!window.API?.siteSettings?.updateAcademyForm) return;
    if (!state.academy?.regForm) return;
    const doSync = () => {
        window.API.siteSettings.updateAcademyForm({
            fields: state.academy.regForm.fields,
            paymentAccounts: state.academy.regForm.paymentAccounts
        })
        .then(() => console.log('[academy form] ✅ Synced to backend'))
        .catch(e => console.warn('[academy form] ⚠️ Sync failed:', e.message));
    };
    if (immediate) {
        clearTimeout(__academySyncTimer);
        doSync();
    } else {
        clearTimeout(__academySyncTimer);
        __academySyncTimer = setTimeout(doSync, 500);
    }
}
/* ============================================================
   BACKEND DATA LOADER
   Merges backend data into state. UI stays untouched.
   ============================================================ */
export async function loadDashboardTrend() {
    if (!window.API || !window.API.dashboardStats) return;
    try {
        const now = new Date();
        const firstMonth = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        const days = Math.ceil((now.getTime() - firstMonth.getTime()) / 864e5) + 1;
        const res = await fetch(`${window.API.BASE_URL}/api/admin/dashboard/trend?days=${days}`, {
            headers: {
                'Authorization': 'Bearer ' + (localStorage.getItem('orit_admin_token') || '')
            }
        });
        const json = await res.json();
        const trend = json?.data?.trend || [];

        // Group by month → label + count
        const monthMap = new Map();
        const months = Array.from({ length: 12 }, (_, index) =>
            new Date(firstMonth.getFullYear(), firstMonth.getMonth() + index, 1)
        );
        months.forEach(month => {
            const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
            monthMap.set(key, { count: 0, revenue: 0 });
        });
        trend.forEach(point => {
            const key = String(point.date).slice(0, 7);
            const existing = monthMap.get(key) || { count: 0, revenue: 0 };
            monthMap.set(key, {
                count: existing.count + (point.count || 0),
                revenue: existing.revenue + (point.revenue || 0)
            });
        });

        const sorted = Array.from(monthMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));

        state.traffic       = sorted.map(([, v]) => v.count);
        state.trafficLabels = sorted.map(([k]) => {
            const [year, month] = k.split('-').map(Number);
            return new Date(year, month - 1, 1).toLocaleString('en-US', { month: 'short' });
        });
    } catch (e) {
        console.warn('[dashboard] trend load failed:', e.message);
        state.traffic = Array(12).fill(0);
        const now = new Date();
        state.trafficLabels = Array.from({ length: 12 }, (_, index) =>
            new Date(now.getFullYear(), now.getMonth() - 11 + index, 1)
                .toLocaleString('en-US', { month: 'short' })
        );
    }
}

   export async function loadFromBackend() {
    if (!BACKEND || !window.API.hasToken()) return;
    try {
        const [svc, pkg, crs, prt, bks, enr, med, enrq, ann, cres, inq, cat, ptype, studio, brand, social, footer, direct, servicesPage, servicesForm, academyForm, faqs, academyAccess, proof, aboutStory, aboutStudio, portfolioCats, portfolioProjs, eventTypes, coreServices, shopSoon, shopSubs, shopProds, rentalSoon, rentalItems, securitySettings, termsSettings] = await Promise.all([
            window.API.services.list().catch(() => null),
            window.API.packages.list().catch(() => null),
            window.API.courses.list().catch(() => null),
            window.API.portfolio.list().catch(() => null),
            window.API.bookings.list().catch(() => null),
            window.API.enrollments.list().catch(() => null),
            window.API.media.list().catch(() => null),
            window.API.enrollmentRequests.list().catch(() => null),
            window.API.announcements.list().catch(() => null),
            window.API.courseResources.list().catch(() => null),
            window.API.inquiries.list().catch(() => null),
            window.API.courseCategories.list().catch(() => null),
            window.API.packageTypes.list().catch(() => null),
            window.API.siteSettings.getStudio().catch(() => null),
            window.API.siteSettings.getBrand().catch(() => null),
            window.API.siteSettings.getSocial().catch(() => null),
            window.API.siteSettings.getFooter().catch(() => null),
            window.API.siteSettings.getDirect().catch(() => null),
            window.API.siteSettings.getServicesPage().catch(() => null),
            window.API.siteSettings.getServicesForm().catch(() => null),
            window.API.siteSettings.getAcademyForm().catch(() => null),
            window.API.siteSettings.getFaqs().catch(() => null),
            window.API.siteSettings.getAcademyAccess().catch(() => null),
            window.API.siteSettings.getProof().catch(() => null),
            window.API.siteSettings.getAboutStory().catch(() => null),
            window.API.siteSettings.getAboutStudio().catch(() => null),
            window.API.siteSettings.getPortfolioCategories().catch(() => null),
            window.API.siteSettings.getPortfolioProjects().catch(() => null),
            window.API.siteSettings.getEventTypes().catch(() => null),
            window.API.siteSettings.getCoreServices().catch(() => null),
            window.API.siteSettings.getShopComingSoon().catch(() => null),
            window.API.siteSettings.getShopSubscribers().catch(() => null),
            window.API.siteSettings.getShopProducts().catch(() => null),
            window.API.siteSettings.getRentalComingSoon().catch(() => null),
            window.API.siteSettings.getRentalItems().catch(() => null),
            window.API.siteSettings.getSecurity().catch(() => null),
            window.API.siteSettings.getTerms().catch(() => null),
        ]);
        if (aboutStory?.data?.about) {
           state.about = state.about || {};
            const incoming = Object.assign({}, aboutStory.data.about);
       if (!Array.isArray(incoming.valueCards) || incoming.valueCards.length === 0) {
          delete incoming.valueCards;
                      }
       if (!Array.isArray(incoming.team) || incoming.team.length === 0) {
           delete incoming.team;
                   }
        state.about.story = Object.assign(state.about.story || {}, incoming);
                 }
       if (aboutStudio?.data?.about) {
            state.about = state.about || {};
            const inc = Object.assign({}, aboutStudio.data.about);
            if (!Array.isArray(inc.photos) || inc.photos.length === 0) delete inc.photos;
            if (!Array.isArray(inc.gear) || inc.gear.length === 0) delete inc.gear;
            state.about.studio = Object.assign(state.about.studio || {}, inc);
        }
        if (portfolioCats?.data?.categories && Array.isArray(portfolioCats.data.categories) && portfolioCats.data.categories.length) {
            state.portfolio = state.portfolio || {};
            state.portfolio.categories = portfolioCats.data.categories.map(c => ({
                id: String(c.id),
                name: c.name || '',
                nameAm: c.nameAm || '',
                desc: c.desc || '',
                descAm: c.descAm || '',
                visible: c.visible !== false,
            }));
        }
        if (portfolioProjs?.data?.projects && Array.isArray(portfolioProjs.data.projects) && portfolioProjs.data.projects.length) {
            state.portfolio = state.portfolio || {};
            state.portfolio.projects = portfolioProjs.data.projects.map(p => ({
                id: String(p.id),
                _backendId: String(p.id),
                cover: p.cover || '',
                title: p.title || '',
                titleAm: p.titleAm || '',
                cat: p.cat || '',
                year: p.year || '',
                status: p.status || 'published',
                story: p.story || '',
                storyAm: p.storyAm || '',
                gallery: p.gallery || '',
                videoId: p.videoId || '',
            }));
        }
        if (proof?.data?.proof) {
            state.home.proof = Object.assign(state.home.proof || {}, proof.data.proof);
            if(!state.home.proof.headingAm)state.home.proof.headingAm='በታዋቂ ብራንዶች የታመነ';
            if(proof.data.proof.navbar){
                const nav=proof.data.proof.navbar;
                if(Array.isArray(nav.items))state.navbar.items=nav.items;
                state.navbar.loginToggle=nav.loginToggle!==false;
                state.navbar.bookNowLabel=nav.bookNowLabel||'Book Now';
                state.navbar.bookNowLabelAm=nav.bookNowLabelAm||'አሁን ይመዝገቡ';
                state.navbar.bookNowTarget=nav.bookNowTarget||'services';
                state.settings.navigation.loginReg=nav.loginReg!==false;
                state.settings.navigation.mobileStyle=nav.mobileStyle==='fullscreen'?'fullscreen':'drawer';
            }
            if(proof.data.proof.hero)state.home.hero=Object.assign(state.home.hero||{},proof.data.proof.hero);
            if (Array.isArray(proof.data.proof.testimonials)) state.testimonials = proof.data.proof.testimonials;
            if(proof.data.proof.aboutSnippet)state.home.aboutSnippet=Object.assign(state.home.aboutSnippet||{},proof.data.proof.aboutSnippet);
            const curated=proof.data.proof.curated;
            if(curated&&Array.isArray(curated.works)){
                state.home.curated=Object.assign(state.home.curated||{},curated);
                state.home.curated.projectIds=curated.works.filter(work=>work.source==='project').map(work=>String(work.id));
                state.home.curated.customWorks=curated.works.filter(work=>work.source!=='project');
                state.home.curated.overrides=state.home.curated.overrides||{};
            }
        }

                // Real admin users from backend
        try {
            const usersRes = await window.API.users.list();
            if (usersRes?.data?.users) {
                state.users = usersRes.data.users.map(u => ({
                    id: u.id,
                    _backendId: u.id,
                    name: u.full_name || u.email,
                    email: u.email,
                    phone: u.phone || '',
                    role: u.role || 'user',
                    status: u.status || 'active',
                    created_at: u.created_at || null,
                    _pw: null,
                    forceChange: false,
                }));
                console.log('[backend] Users loaded:', state.users.length);
            }
        } catch (e) { console.warn('[users] load failed:', e.message); }
        if (studio?.data?.studio) state.contact.studio = studio.data.studio;
        if (brand?.data?.brand) state.settings.brand = Object.assign(state.settings.brand || {}, brand.data.brand);
                if (securitySettings?.data?.security) {
            state.settings.security = Object.assign(state.settings.security || {}, securitySettings.data.security);
        }
        if (termsSettings?.data?.terms) {
            state.settings = state.settings || {};
            state.settings.terms = Object.assign(state.settings.terms || {}, termsSettings.data.terms);
        }
       if (social?.data?.social) state.settings.social = Object.assign(state.settings.social || {}, social.data.social);
        if (footer?.data?.footer) {
    const f = footer.data.footer;
    const KNOWN = ['home','about','portfolio','services','academy','shop','contact'];
    f.columns = (f.columns || []).map(col => {
        let linksArr = col.links;
        if (typeof linksArr === 'string') {
            linksArr = linksArr.split('\n').map(s => s.trim()).filter(Boolean).map(label => ({
                label,
                target: KNOWN.find(t => t.toLowerCase() === label.toLowerCase().replace(/\s+/g,'')) || 'home'
            }));
        } else if (!Array.isArray(linksArr)) {
            linksArr = [];
        }
        return { title: col.title || 'Column', links: linksArr };
    });
    state.settings.footer = f;
    state.home.footer=state.home.footer||{};
    if(typeof f.blurb==='string')state.home.footer.blurb=f.blurb;
    if(typeof f.blurbAm==='string')state.home.footer.blurbAm=f.blurbAm;
    if(typeof f.copyrightCustom==='string'&&f.copyrightCustom)state.home.footer.copyright=f.copyrightCustom;
    if(Array.isArray(f.navLinks))state.home.footer.navLinks=f.navLinks;
    if(Array.isArray(f.legalLinks))state.home.footer.legal=f.legalLinks;
}
if (direct?.data?.direct) state.contact.direct = direct.data.direct;
if(direct?.data?.direct||studio?.data?.studio){
    state.home.footer.contact=Object.assign(state.home.footer.contact||{},{
        phone:state.contact.direct?.phone||'',
        email:state.contact.direct?.email||'',
        address:state.contact.studio?.address||''
    });
}
        if (servicesPage?.data?.services) state.services.page = servicesPage.data.services;
        if (servicesForm?.data?.form) state.services.form = servicesForm.data.form;
        if (academyForm?.data?.form) {
    if (academyForm.data.form.fields) state.academy.regForm.fields = academyForm.data.form.fields;
    if (Array.isArray(academyForm.data.form.paymentAccounts) && academyForm.data.form.paymentAccounts.length) {
        state.academy.regForm.paymentAccounts = academyForm.data.form.paymentAccounts;
    }
}if (faqs?.data?.faqs) state.services.faqs = faqs.data.faqs;
        if (academyAccess?.data?.access) {
            state.settings = state.settings || {};
            state.settings.academy = state.settings.academy || {};
            state.settings.academy.access = academyAccess.data.access;
            console.log('[backend] Days per course loaded:', academyAccess.data.access.daysPerCourse);
        }

        if (eventTypes?.data?.types && Array.isArray(eventTypes.data.types)) {
            state.services = state.services || {};
            state.services.eventTypes = eventTypes.data.types.map(e => ({
                id: String(e.id),
                _backendId: String(e.id),
                name: e.name || '',
                nameAm: e.nameAm || '',
            }));
        }

        // Load Core Services from the standard Supabase 'services' table
        if (svc?.data?.services && Array.isArray(svc.data.services)) {
            state.services = state.services || {};
            state.services.coreServices = svc.data.services.map(s => ({
                id: String(s.id),
                _backendId: String(s.id),
                icon: s.icon || 'ph-camera',
                name: s.name || '',
                nameAm: s.name_am || '', 
                short: s.description || '', 
                shortAm: s.description_am || '',
                price: s.base_price ? String(s.base_price) : '', 
                priceAm: s.price_am || '',
                estimatedDuration: s.estimated_duration || '',
                created_at: s.created_at || null,
                updated_at: s.updated_at || null,
                features: s.features || '',
                featuresAm: s.features_am || '',
            }));
        }

        if (shopSoon?.data?.shop) {
            state.shop = state.shop || {};
            state.shop.comingSoon = Object.assign(state.shop.comingSoon || {}, shopSoon.data.shop);
        }
        if (shopSubs?.data?.subscribers && Array.isArray(shopSubs.data.subscribers)) {
            state.shop = state.shop || {};
            state.shop.subscribers = shopSubs.data.subscribers;
        }

        if (shopProds?.data?.products && Array.isArray(shopProds.data.products)) {
            state.shop = state.shop || {};
            state.shop.products = shopProds.data.products;
        }

        if (rentalSoon?.data?.rental) {
            state.rental = state.rental || {};
            state.rental.comingSoon = Object.assign(state.rental.comingSoon || {}, rentalSoon.data.rental);
        }

        if (rentalItems?.data?.items && Array.isArray(rentalItems.data.items)) {
            state.rental = state.rental || {};
            state.rental.inventory = rentalItems.data.items;
        }

        try {
            const rsubs = await window.API.siteSettings.getRentalSubscribers();
            if (rsubs?.data?.subscribers) state.rentalSubscribers = rsubs.data.subscribers;
        } catch (e) { console.warn('[rental subscribers] load failed:', e.message); }


        // Course categories from backend
        try {
            const cats = await window.API.courseCategories.list();
            if (cats?.data?.categories?.length) {
                state.academy.categories = cats.data.categories.map(c => ({
                    id: c.id,
                    _backendId: c.id,
                    name: c.name,
                    nameAm: c.name_am || '',
                }));
            }
        } catch (e) { console.warn('[categories] load failed:', e.message); }

                // Package Types
        if (ptype?.data?.types && Array.isArray(ptype.data.types)) {
            state.services.packageTypes = ptype.data.types.map(t => ({
                id: t.id,
                _backendId: t.id,
                name: t.name,
                nameAm: t.name_am || '',
            }));
            console.log('[backend] Package types loaded:', state.services.packageTypes.length);
        }

        // Packages
        if (pkg?.data?.packages?.length) {
            state.services.packages = pkg.data.packages.map(p => ({
                id: p.id,
                _backendId: p.id,
                name: p.name,
                type: p.type || '',
                desc: p.description || '',
                price: p.price,
                duration: p.duration || '',
                visible: p.is_active !== false,
                popular: !!p.is_popular,
                display_order: Number(p.display_order) || 0,
                features: Array.isArray(p.includes) ? p.includes.join('\n') : ''
            }));
        }

        // Courses
        if (crs?.data?.courses?.length) {
            state.academy.courses = crs.data.courses.map(c => ({
                id: c.id,
                _backendId: c.id,
                name: c.title,
                cat: (state.academy.categories.find(x => x.name === c.category) || {}).id || c.category || '',
                img: c.featured_image || '',
                badges: '',
                level: c.level || 'Beginner',
                desc: c.description || '',
                duration: c.duration || '',
                priceClass: c.price,
                priceOnline: c.price,
                curriculum: '',
                instructor: c.instructor || '',
                maxSeats: 14,
                status: c.is_published ? 'published' : 'draft',
                fileType: 'Link',
                file: ''
            }));
        }

         // Course Categories
        if (cat?.data?.categories?.length) {
            state.academy.categories = cat.data.categories.map(c => ({
                id: c.id,
                _backendId: c.id,
                name: c.name,
                nameAm: c.name_am || '',
          }));
          console.log('[backend] Categories loaded:', state.academy.categories.length);
        }

        // Portfolio → projects
        if (prt?.data?.items?.length && !state.portfolio.projects?.length) {
            state.portfolio.projects = prt.data.items.map(p => ({
                id: p.id,
                _backendId: p.id,
                title: p.title,
                cat: (p.category || 'portrait').toLowerCase(),
                cover: p.image_url || '',
                gallery: p.image_url || '',
                story: p.description || '',
                client: '',
                date: '',
                tags: '',
                status: 'published',
                year: new Date(p.created_at).getFullYear().toString()
            }));
        }

        // Bookings
        if (bks?.success && Array.isArray(bks?.data?.bookings)) {
            state.bookings = bks.data.bookings.map(b => ({
                id: b.id,
                _backendId: b.id,
                ref: b.booking_number,
                client: b.customer_name,
                phone: b.customer_phone || '',
                event: b.event_type || 'Other',
                services: b.packages?.name ? [b.packages.name] : (b.services?.name ? [b.services.name] : []),
                total: Number(b.total_price) || 0,
                date: b.event_date,
                time: b.event_time || '',
                address: b.location || '',
                notes: b.notes || '',
                attachment: b.attachment || b.attachment_url || b.screenshot || b.screenshot_url || b.payment_screenshot || b.payment_screenshot_url || (Array.isArray(b.attachments) ? b.attachments[0] : ''),
                status: b.status,
                at: b.created_at
            }));
        }

        // Media
        if (Array.isArray(med?.data?.media)) {
            const backendMedia = med.data.media.map(m => ({
                id: m.id,
                _backendId: m.id,
                key: m.key || '',
                name: m.filename,
                url: m.url,
                type: m.mime_type?.startsWith('video/') ? 'video' : (m.mime_type?.startsWith('image/') ? 'image' : 'file'),
                size: Math.round((m.size_bytes || 0) / 1024) + ' KB',
                alt: m.alt_text || '',
                tags: '',
                at: m.uploaded_at,
                _trashedAt: m.trashed_at || ''
            }));
            const backendIds = new Set(backendMedia.map(m => String(m._backendId)));
            state.media = backendMedia.filter(m => !m._trashedAt);
            state.trash = [
                ...backendMedia.filter(m => m._trashedAt),
                ...(state.trash || []).filter(m => !backendIds.has(String(m._backendId || m.id)))
            ];
        }

        // Announcements → studentEnv.announcements
        if (ann?.data?.announcements?.length) {
            state.studentEnv.announcements = ann.data.announcements.map(a => ({
                id: a.id,
                _backendId: a.id,
                title: a.title,
                body: a.body,
                publishAt: a.published_at || a.created_at || new Date().toISOString(),
                date: (a.published_at || a.created_at || '').slice(0, 10),
                published: a.is_published !== false,
                type: a.type || 'update',
            }));
        }

                // Course resources → videos + documents + downloads
        if (cres?.data?.resources?.length) {
            const all = cres.data.resources;


                        // Lessons
            state.studentEnv.lessons = all
                .filter(r => r.resource_type === 'lesson')
                .map(l => ({
                    id: l.id,
                    _backendId: l.id,
                    title: l.title,
                    titleAm: '',
                    course: l.course_id,
                    fileType: l.content_url ? 'Link' : 'File',
                    file: l.content_url || '',
                    desc: l.description || '',
                    descAm: '',
                    status: l.is_published === false ? 'draft' : 'published',
                }));

            // Videos
            state.studentEnv.videos = all
                .filter(r => r.resource_type === 'video')
                .map(v => ({
                    id: v.id,
                    _backendId: v.id,
                    title: v.title,
                    course: v.course_id,
                    lesson: v.lesson_id ? String(v.lesson_id) : '',
                    desc: v.description || '',
                    duration: v.duration || '',
                    status: v.is_published === false ? 'draft' : 'published',
                    source: v.youtube_video_id ? 'yt-embed' : 'direct',
                    embed: v.youtube_video_id
                        ? `<iframe src="https://www.youtube.com/embed/${v.youtube_video_id}"></iframe>`
                        : (v.content_url || ''),
                    videoId: v.youtube_video_id || '',
                    thumb: v.thumbnail_url || (v.youtube_video_id ? ytThumb(v.youtube_video_id) : ''),
                }));

            // Documents
            state.studentEnv.documents = all
                .filter(r => r.resource_type === 'document')
                .map(d => ({
                    id: d.id,
                    _backendId: d.id,
                    title: d.title,
                    course: d.course_id,
                    lesson: d.lesson_id ? String(d.lesson_id) : '',
                    desc: d.description || '',
                    status: d.is_published === false ? 'draft' : 'published',
                    source: 'link',
                    fileUrl: d.content_url || '',
                    fileName: (d.content_url || '').split('/').pop() || '',
                    file: (d.content_url || '').split('/').pop() || '',
                    downloadable: d.is_downloadable !== false,
                    downloads: d.download_count || 0,
                }));

            // Downloads (zips, packs)
            state.studentEnv.downloads = all
                .filter(r => r.resource_type === 'download')
                .map(f => ({
                    id: f.id,
                    _backendId: f.id,
                    title: f.title,
                    course: f.course_id,
                    size: f.file_size || '',
                    url: f.content_url || '',
                    status: f.is_published === false ? 'draft' : 'published',
                }));

            console.log('[backend] Resources loaded:',
                state.studentEnv.videos.length, 'videos,',
                state.studentEnv.documents.length, 'documents,',
                state.studentEnv.downloads.length, 'downloads',
                state.studentEnv.lessons.length, 'lessons');
        }

                                // Guest enrollment requests — ONE source of truth, extended shape
                // so both Enrollment Requests and Registrations Inbox render from it.
            if (enrq?.data?.requests) {
        const extended = enrq.data.requests.map(r => {
            const courseIds = Array.isArray(r.course_ids) ? r.course_ids : [];
            const courseNames = courseIds.map(courseId => {
                const course = state.academy.courses.find(c => sameId(c.id, courseId));
                return course?.name || String(courseId);
            });
            return {
                // Shared identity
                id: r.id,
                _backendId: r.id,
                // Enrollment Requests shape
                student: r.full_name,
                sid: 'OP-' + String(r.id).padStart(3, '0'),
                email: r.email || '',
                phone: r.phone || '',
                course: courseNames.join(', '),
                payLink: r.screenshot_url || '',
                // Registrations Inbox shape
                ref: 'REG-' + String(r.id).padStart(4, '0'),
                age: r.age || '',
                gender: r.gender || '',
                mode: r.mode || '',
                courses: courseNames,
                total: Number(r.total_amount) || 0,
                proof: r.screenshot_url || r.payment_screenshot || '',
                notes: r.notes || '',
                at: r.created_at || '',
                // Single canonical status — DB values: pending / approved / rejected
                status: r.status,
            };
        });
        state.studentEnv.enrollmentRequests = extended;
        state.academy.registrations = extended;

    const approvedReqs = enrq.data.requests.filter(r => r.status === 'approved');

    approvedReqs.forEach(r => {
    const studentId = 'OP-' + String(r.id).padStart(3, '0');
    const uiStatus = r.status === 'approved' ? 'Active'
                   : r.status === 'blocked'  ? 'Blocked'
                   : r.status === 'expired'  ? 'Expired'
                   : 'Active';

    const existing = state.studentEnv.students.find(
        s => s.email === r.email || s.sid === studentId || s._backendId === r.id
    );

        const expiresAt = r.expires_at ? String(r.expires_at).slice(0, 10) : '';

    if (existing) {
        // Always sync backendId + status from DB (so buttons work)
        existing._backendId = r.id;
        existing.sid = studentId;
        existing.status = uiStatus;
        existing.name = r.full_name;
        existing.phone = r.phone || '';
        existing.courses = Array.isArray(r.course_ids) ? r.course_ids.join(', ') : '';
        existing.expires = expiresAt;
        existing.mode = r.mode || 'classroom';
    } else {
        state.studentEnv.students.push({
            id: uid(),
            _backendId: r.id,
            name: r.full_name,
            sid: studentId,
            email: r.email || '',
            phone: r.phone || '',
            courses: Array.isArray(r.course_ids) ? r.course_ids.join(', ') : '',
            status: uiStatus,
            expires: expiresAt,
            mode: r.mode || 'classroom'
        });
    }
});

}
                // Inquiries / Reports → state.contact.inquiries
        if (inq?.data?.inquiries?.length) {
            state.contact.inquiries = inq.data.inquiries.map(i => ({
                id: i.id,
                _backendId: i.id,
                name: i.name,
                email: i.email,
                phone: i.phone || '',
                subject: i.subject || '',
                msg: i.message,
                service: i.service || '',
                type: i.type || 'inquiry',
                issue_type: i.issue_type || '',
                screenshot_url: i.screenshot_url || '',
                status: i.status || 'new',
                starred: !!i.starred,
                read: !!i.read,
                thread: Array.isArray(i.thread)
                    ? i.thread.filter((e, idx, arr) =>
                        idx === arr.findIndex(o => o.at === e.at && o.text === e.text))
                    : [],
                at: i.created_at,
            }));
            console.log('[backend] Inquiries loaded:', state.contact.inquiries.length);
        }

                // Load shop orders from backend
        try {
            const ordersRes = await window.API.shopOrders.list();
            if (ordersRes?.data?.orders) {
                state.shopOrders = ordersRes.data.orders;
                console.log('[backend] Shop orders loaded:', state.shopOrders.length);
            }
        } catch (e) { console.warn('[shop orders] load failed:', e.message); }

        // Load real notifications from backend
        await loadNotifications();

        save();
        console.log('[backend] Data merged into state ✓');
    } catch (e) {
        console.warn('[backend] Load failed:', e.message);
    }
}
