/* ============================================================
   ORIT PRODUCTION — Backend API Client (LOCAL TEAM REVIEW MODE)
   ============================================================ */
import { CacheManager } from './core/cache.js';
import { API_BASE_URL } from './config.js';

// Hardcoded local settings so login works without .env files
const SUPABASE_URL = 'https://qajcjxsmluvnkxtgrhly.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_6yhAnk-K_ko47wM7ZmzfYw_CXtw_la4';

const TOKEN_KEY = 'orit_admin_token';
const USER_KEY = 'orit_admin_user';

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function setToken(t) { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); }
function getUser() { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch(e) { return null; } }
function setUser(u) { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); }


async function apiCall(endpoint, options = {}) {
    // Only cache GET requests
    const isGet = !options.method || options.method === 'GET';
    const useCache = isGet && options.cache !== 'no-store';
    const cacheKey = `api_${endpoint}`;

    if (useCache) {
        const cachedData = CacheManager.get(cacheKey);
        if (cachedData) {
            console.log('[api] Serving from cache:', endpoint);
            return cachedData;
        }
    }

    // If not cached (or it's a POST/PATCH/DELETE), hit the network
    const token = getToken();
    const res = await fetch(API_BASE_URL + endpoint, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': 'Bearer ' + token } : {}),
            ...options.headers
        }
    });
    
    const data = await res.json().catch(() => ({}));
    
    if (!res.ok) {
        const err = new Error(data?.error?.message || 'API request failed');
        err.code = data?.error?.code;
        err.status = res.status;
        throw err;
    }

    // Save successful GET requests to cache (e.g., cache for 2 minutes)
    if (useCache) {
        CacheManager.set(cacheKey, data, 1000 * 60 * 2); 
    }
    if (!isGet) {
        // Find the base endpoint (e.g., "/api/admin/portfolio/123" becomes "/api/admin/portfolio")
        const baseEndpoint = endpoint.split('/').slice(0, 4).join('/');
        CacheManager.invalidate(`api_${baseEndpoint}`);
        // Also clear the exact endpoint just in case
        CacheManager.invalidate(cacheKey);
        console.log('[api] 🗑️ Cache cleared for:', baseEndpoint);
    }

    return data;
}

window.API = {
    BASE_URL: API_BASE_URL,
    isAvailable() { return true; },
    hasToken() { return !!getToken(); },

    // ---------- AUTH ----------
    async login(email, password) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { 'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error_description || data?.msg || 'Invalid credentials');
    
    setToken(data.access_token);
    setUser(data.user);

    // Login audit logging must not delay the authenticated session.
    fetch(`${API_BASE_URL}/api/auth/log-login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + data.access_token },
            body: JSON.stringify({ device: navigator.userAgent })
        }).then(response => {
            if (!response.ok) console.warn('[login] Audit log request failed:', response.status);
        }).catch(error => {
            console.warn('[login] Audit log request failed:', error.message);
        });

    return data;
},

    logout() { 
        setToken(null); 
        setUser(null); 
        CacheManager.clear();
    },
    
    savedUser() { 
        return getUser(); 
    },
    
    async me() {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        try {
            const r = await apiCall('/api/protected/me', {
                cache: 'no-store',
                signal: controller.signal
            });
            return r.data;
        } catch (error) {
            if (controller.signal.aborted) {
                throw new Error('Session verification timed out. Please try again.');
            }
            throw error;
        } finally {
            clearTimeout(timeout);
        }
    },

    // ---------- DASHBOARD ----------
    async dashboardStats() { return (await apiCall('/api/admin/dashboard/stats')).data; },

    // ---------- SERVICES ----------
    services: {
        list:   () => apiCall('/api/admin/services'),
        create: (d) => apiCall('/api/admin/services', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/services/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/services/' + id, { method: 'DELETE' })
    },

    // ---------- PACKAGES ----------
    packages: {
        list:   () => apiCall('/api/admin/packages'),
        create: (d) => apiCall('/api/admin/packages', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/packages/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/packages/' + id, { method: 'DELETE' })
    },

    // ---------- COURSES ----------
    courses: {
        list:   () => apiCall('/api/admin/courses'),
        create: (d) => apiCall('/api/admin/courses', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/courses/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/courses/' + id, { method: 'DELETE' })
    },

    // ---------- PORTFOLIO ----------
    portfolio: {
        list:   () => apiCall('/api/admin/portfolio'),
        create: (d) => apiCall('/api/admin/portfolio', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/portfolio/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/portfolio/' + id, { method: 'DELETE' })
    },

    heroSlides: {
        list: () => apiCall('/api/admin/hero-slides'),
        create: (d) => apiCall('/api/admin/hero-slides', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/hero-slides/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/hero-slides/' + id, { method: 'DELETE' })
    },

    // ---------- USERS ----------
        // ---------- USERS ----------
    users: {
        list: () => apiCall('/api/admin/users'),
        updateRole: (id, role) => apiCall('/api/admin/users/' + id + '/role', { method: 'PATCH', body: JSON.stringify({ role }) }),
        create: (d) => apiCall('/api/admin/users', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/users/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/users/' + id, { method: 'DELETE' }),
        resetPassword: (id, password, forceChange = true) => apiCall('/api/admin/users/' + id + '/reset-password', { method: 'POST', body: JSON.stringify({ password, forceChange }) }),
        async changeMyPassword(newPassword) {
            const token = getToken();
            const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
                method: 'PUT',
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: newPassword }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json?.msg || json?.error_description || 'Password change failed');

            // Tell our backend to clear the force_change flag
            await apiCall('/api/protected/clear-force-change', { method: 'POST' });

            return json;
        },

    },

        // ---------- NOTIFICATIONS ----------
    notifications: {
        list: () => apiCall('/api/notifications'),
        markRead: (id) => apiCall('/api/notifications/' + id + '/read', { method: 'PATCH' }),
        markAllRead: () => apiCall('/api/notifications/read-all', { method: 'POST' }),
        remove: (id) => apiCall('/api/notifications/' + id, { method: 'DELETE' })
    },

    // ---------- STUDENTS (derived from approved enrollments) ----------
        students: {
    list: () => apiCall('/api/admin/students'),
    create: (d) => apiCall('/api/admin/students', {   // <-- ADD THIS
        method: 'POST',
        body: JSON.stringify(d)
    }),
    updateStatus: (id, status) => apiCall('/api/admin/students/' + id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status })
    }),
    update: (id, d) => apiCall('/api/admin/students/' + id, {   // <-- must exist
        method: 'PATCH',
        body: JSON.stringify(d)
    }),
    remove: (id) => apiCall('/api/admin/students/' + id, { method: 'DELETE' }),
},

    courseCategories: {
    list:   () => apiCall('/api/admin/course-categories'),
    create: (d) => apiCall('/api/admin/course-categories', { method: 'POST', body: JSON.stringify(d) }),
    update: (id, d) => apiCall('/api/admin/course-categories/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
    remove: (id) => apiCall('/api/admin/course-categories/' + id, { method: 'DELETE' })
},    

    packageTypes: {
    list:   () => apiCall('/api/admin/package-types'),
    create: (d) => apiCall('/api/admin/package-types', { method: 'POST', body: JSON.stringify(d) }),
    update: (id, d) => apiCall('/api/admin/package-types/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
    remove: (id) => apiCall('/api/admin/package-types/' + id, { method: 'DELETE' })
},

    siteSettings: {
        getTerms:    () => apiCall('/api/site-settings/terms'),
        updateTerms: (d) => apiCall('/api/site-settings/terms', { method: 'PATCH', body: JSON.stringify(d) }),
        getProof: () => apiCall('/api/site-settings/proof'),
        updateProof: (d) => apiCall('/api/site-settings/proof', { method: 'PATCH', body: JSON.stringify(d) }),
        getAboutStory:    () => apiCall('/api/site-settings/about-story'),
        updateAboutStory: (d) => apiCall('/api/site-settings/about-story', { method: 'PATCH', body: JSON.stringify(d) }),
        getAboutStudio:    () => apiCall('/api/site-settings/about-studio'),
        updateAboutStudio: (d) => apiCall('/api/site-settings/about-studio', { method: 'PATCH', body: JSON.stringify(d) }),
        getPortfolioCategories:    () => apiCall('/api/site-settings/portfolio-categories'),
        updatePortfolioCategories: (d) => apiCall('/api/site-settings/portfolio-categories', { method: 'PATCH', body: JSON.stringify(d) }),
        getPortfolioProjects:    () => apiCall('/api/site-settings/portfolio-projects'),
        updatePortfolioProjects: (d) => apiCall('/api/site-settings/portfolio-projects', { method: 'PATCH', body: JSON.stringify(d) }),
        getStudio: () => apiCall('/api/site-settings/studio'),
        updateStudio: (d) => apiCall('/api/site-settings/studio', { method: 'PATCH', body: JSON.stringify(d) }),
        getBrand: () => apiCall('/api/site-settings/brand'),
        updateBrand: (d) => apiCall('/api/site-settings/brand', { method: 'PATCH', body: JSON.stringify(d) }),
    getSocial: () => apiCall('/api/site-settings/social'),
    updateSocial: (d) => apiCall('/api/site-settings/social', { method: 'PATCH', body: JSON.stringify(d) }),
    
    getFooter: () => apiCall('/api/site-settings/footer'),
updateFooter: (d) => apiCall('/api/site-settings/footer', { method: 'PATCH', body: JSON.stringify(d) }),
    getDirect: () => apiCall('/api/site-settings/direct'),
        updateDirect: (d) => apiCall('/api/site-settings/direct', { method: 'PATCH', body: JSON.stringify(d) }),
    getContactForm: () => apiCall('/api/site-settings/contact-form'),
    updateContactForm: (d) => apiCall('/api/site-settings/contact-form', { method: 'PATCH', body: JSON.stringify(d) }),
    getEmailTemplates: () => apiCall('/api/site-settings/email-templates'),
    updateEmailTemplates: (d) => apiCall('/api/site-settings/email-templates', { method: 'PATCH', body: JSON.stringify(d) }),
    getServicesPage: () => apiCall('/api/site-settings/services'),
        updateServicesPage: (d) => apiCall('/api/site-settings/services', { method: 'PATCH', body: JSON.stringify(d) }),
        getServicesForm: () => apiCall('/api/site-settings/services-form'),
        updateServicesForm: (d) => apiCall('/api/site-settings/services-form', { method: 'PATCH', body: JSON.stringify(d) }),
        getAcademyForm: () => apiCall('/api/site-settings/academy-form'),
        updateAcademyForm: (d) => apiCall('/api/site-settings/academy-form', { method: 'PATCH', body: JSON.stringify(d) }),
        getFaqs: () => apiCall('/api/site-settings/faqs'),
        updateFaqs: (d) => apiCall('/api/site-settings/faqs', { method: 'PATCH', body: JSON.stringify(d) }),
        getEventTypes: () => apiCall('/api/site-settings/event-types'),
        updateEventTypes: (d) => apiCall('/api/site-settings/event-types', { method: 'PATCH', body: JSON.stringify(d) }),
        getCoreServices: () => apiCall('/api/site-settings/core-services'),
        updateCoreServices: (d) => apiCall('/api/site-settings/core-services', { method: 'PATCH', body: JSON.stringify(d) }),
        getShopComingSoon: () => apiCall('/api/site-settings/shop-coming-soon'),
        updateShopComingSoon: (d) => apiCall('/api/site-settings/shop-coming-soon', { method: 'PATCH', body: JSON.stringify(d) }),
        getShopSubscribers: () => apiCall('/api/site-settings/shop-subscribers'),
        broadcastShopSubscribers: (recipients, subject, body) => apiCall('/api/site-settings/shop-subscribers/broadcast', {
            method: 'POST',
            body: JSON.stringify({ recipients, subject, body })
        }),        getShopProducts: () => apiCall('/api/site-settings/shop-products'),
        updateShopProducts: (d) => apiCall('/api/site-settings/shop-products', { method: 'PATCH', body: JSON.stringify(d) }),
        getRentalComingSoon: () => apiCall('/api/site-settings/rental-coming-soon'),
        updateRentalComingSoon: (d) => apiCall('/api/site-settings/rental-coming-soon', { method: 'PATCH', body: JSON.stringify(d) }),
        getRentalItems: () => apiCall('/api/site-settings/rental-items'),
        updateRentalItems: (d) => apiCall('/api/site-settings/rental-items', { method: 'PATCH', body: JSON.stringify(d) }),
        getRentalSubscribers: () => apiCall('/api/site-settings/rental-subscribers'),
        broadcastRentalSubscribers: (recipients, subject, body) => apiCall('/api/site-settings/rental-subscribers/broadcast', {
            method: 'POST',
            body: JSON.stringify({ recipients, subject, body })
        }),
        getAcademyAccess: () => apiCall('/api/site-settings/academy-access'),
        updateAcademyAccess: (d) => apiCall('/api/site-settings/academy-access', { method: 'PATCH', body: JSON.stringify(d) }),
        getSecurity: () => apiCall('/api/site-settings/security'),
        updateSecurity: (d) => apiCall('/api/site-settings/security', { method: 'PATCH', body: JSON.stringify(d) })
    },

    // ---------- SHOP ORDERS ----------
    shopOrders: {
        list: () => apiCall('/api/shop/orders'),
        updateStatus: (id, status, adminNote, trackingInfo) => apiCall('/api/shop/orders/' + id, { method: 'PATCH', body: JSON.stringify({ status, adminNote, trackingInfo }) })
    },

    // ---------- BOOKINGS ----------
    bookings: {
        list: () => apiCall('/api/bookings/admin/all'),
        bulkAction: (ids, action) => apiCall('/api/bookings/admin/bulk', {
            method: 'POST',
            body: JSON.stringify({ ids, action })
        }),
        updateStatus: (id, status) => apiCall('/api/bookings/' + id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) }),
        update: (id, d) => apiCall('/api/bookings/' + id, { method: 'PATCH', body: JSON.stringify(d) })
    },

    // ---------- ENROLLMENTS ----------
    enrollments: {
        list: () => apiCall('/api/enrollments/admin/all'),
        updateStatus: (id, status) => apiCall('/api/enrollments/' + id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) })
    },

        // ---------- ENROLLMENT REQUESTS (guest submissions) ----------
    enrollmentRequests: {
    list: () => apiCall('/api/enrollment-requests/admin/all'),
    updateStatus: (id, status) => apiCall('/api/enrollment-requests/' + id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status })
    }),
    remove: (id) => apiCall('/api/enrollment-requests/' + id, { method: 'DELETE' })
},

        // ---------- MEDIA ----------
    media: {
        list: () => apiCall('/api/admin/media'),
        upload: (fileData, fileName, fileType, folder, alt_text, onProgress) =>
            new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                const token = getToken();
                const payload = JSON.stringify({ fileData, fileName, fileType, folder, alt_text });

                xhr.open('POST', API_BASE_URL + '/api/admin/media/upload');
                xhr.setRequestHeader('Content-Type', 'application/json');
                if (token) xhr.setRequestHeader('Authorization', 'Bearer ' + token);

                xhr.upload.addEventListener('progress', event => {
                    if (!event.lengthComputable) return;
                    const uploadProgress = event.total ? Math.round((event.loaded / event.total) * 85) : 0;
                    onProgress?.(10 + uploadProgress, event.loaded >= event.total ? 'Processing...' : 'Uploading...');
                });

                xhr.addEventListener('load', () => {
                    let data = {};
                    try { data = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
                    if (xhr.status >= 200 && xhr.status < 300) {
                        onProgress?.(100, 'Complete');
                        resolve(data);
                        return;
                    }
                    reject(new Error(data?.error?.message || data?.message || 'API request failed'));
                });
                xhr.addEventListener('error', () => reject(new Error('Network error while uploading')));
                xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

                onProgress?.(10, 'Uploading...');
                xhr.send(payload);
            }),
        update: (id, d) => apiCall('/api/admin/media/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/media/' + id, { method: 'DELETE' })
    },

    // ---------- ANNOUNCEMENTS ----------
    announcements: {
        list:   () => apiCall('/api/admin/announcements'),
        create: (d) => apiCall('/api/admin/announcements', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/announcements/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/announcements/' + id, { method: 'DELETE' })
    },

    // ---------- STORAGE ----------
    storage: {
        upload: (fileData, fileName, fileType, folder) =>
            apiCall('/api/admin/storage/document', {
                method: 'POST',
                body: JSON.stringify({ fileData, fileName, fileType, folder })
            }),
        remove: (path) =>
            apiCall('/api/admin/storage/delete', {
                method: 'POST',
                body: JSON.stringify({ path })
            })
    },

    

    // ---------- COURSE RESOURCES (Videos, Docs, Downloads, Lessons) ----------
    courseResources: {
        list:   (courseId) => apiCall('/api/admin/course-resources' + (courseId ? '?course_id=' + courseId : '')),
        create: (d) => apiCall('/api/admin/course-resources', { method: 'POST', body: JSON.stringify(d) }),
        update: (id, d) => apiCall('/api/admin/course-resources/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/admin/course-resources/' + id, { method: 'DELETE' })
    },

    // ---------- INQUIRIES / REPORTS ----------
    inquiries: {
        list:   (params) => {
            const qs = new URLSearchParams(params || {}).toString();
            return apiCall('/api/inquiries/admin/all' + (qs ? '?' + qs : ''));
        },
        update: (id, d) => apiCall('/api/inquiries/' + id, { method: 'PATCH', body: JSON.stringify(d) }),
        remove: (id) => apiCall('/api/inquiries/' + id, { method: 'DELETE' })
    },

    // ---------- UPLOADS ----------
    uploads: {
        sign: (fileName, fileType, fileSize) =>
            apiCall('/api/uploads/sign', { method: 'POST', body: JSON.stringify({ fileName, fileType, fileSize }) }),
        async upload(signedUrl, file) {
            const res = await fetch(signedUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
            if (!res.ok) throw new Error('Upload to R2 failed');
            return true;
        }
    }
};