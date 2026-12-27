// 1. Styles and Shared Assets
import '../css/style.css';
import '../css/tailwind.min.css';
import '@shared/orit-player.css';
import '@shared/orit-player.js';

//api
import'./api.js';

// 2. Core Imports
import { state, save, BACKEND } from './core/state.js';
import { render } from './core/router.js';
import * as routerBridge from './core/router.js';
import { loadFromBackend, loadDashboardTrend, loadNotifications } from './core/sync.js'; // Make sure these are exported from sync.js
import { loadPublishedAdminSettings } from './core/admin-settings.js';
import { toast } from './core/utils.js';
import * as modalBridge from './components/modal.js';

// 3. Component Imports
import './components/ui-builder.js';
import './components/modal.js';
import './components/tables.js';

// 4. Feature Imports (Page logic)
import './features/dashboard.js';
import './features/home-editor.js';
import './features/hero-slides.js';
import './features/about-editor.js';
import './features/portfolio.js';
import './features/services.js';
import './features/academy.js';
import './features/shop.js';
import './features/rental.js';
import './features/contact.js';
import './features/media.js';
import './features/notifications.js';
import './features/reports.js';
import './features/settings.js';
import { openChangePass } from './features/users.js'; // Assuming openChangePass is exported here
import { isAdminRole } from './core/roles.js';

// 5. Event Listeners
import './events/click.js';
import './events/input-change.js';
import './events/submit.js';
import './events/media-upload.js';
import './events/late-handlers.js';

Object.assign(window, routerBridge, modalBridge);
Object.assign(window, { state, render });

// 6. Bootstrap Logic
(async () => {
    if (!location.hash) location.hash = '#/dashboard';
    const hasBackendSession = BACKEND && window.API.hasToken();
    const su = hasBackendSession ? window.API.savedUser() : null;
    state.auth = null;
    save();

    if (!hasBackendSession) {
        render();
        return;
    }

    document.querySelector('#loginWrap').innerHTML =
        '<div class="login-card" role="status"><h1>Checking your session…</h1><p class="wel">Please wait while we verify your administrator access.</p></div>';

    let verifiedUser;
    try {
        const me = await window.API.me();
        if (!me?.user || !isAdminRole(me.user.role)) {
            throw new Error('This account does not have an administrator role.');
        }
        verifiedUser = me.user;
    } catch (error) {
        if (error.status === 401 || error.status === 403 || error.message === 'This account does not have an administrator role.') {
            window.API.logout();
        }
        state.auth = null;
        save();
        render();
        toast(error.message || 'Could not verify your administrator session. Please sign in again.', 'err');
        return;
    }

    state.auth = {
        name: verifiedUser.full_name || su?.user_metadata?.full_name || verifiedUser.email || su?.email || '',
        email: verifiedUser.email || su?.email || '',
        role: verifiedUser.role,
        forceChange: verifiedUser.forceChange === true,
        passwordExpired: verifiedUser.passwordExpired === true
    };
    save();
    render();

    if (state.auth.forceChange) {
        toast('Your administrator requires a password change before continuing.', 'warn');
        openChangePass(true);
    } else if (state.auth && state.auth.passwordExpired) {
        toast('Your password has expired. Please set a new one.', 'warn');
        openChangePass(true);
    }

    Promise.all([
        loadFromBackend(),
        loadPublishedAdminSettings(),
        loadDashboardTrend()
    ]).then(() => {
        render();
    }).catch(error => {
        console.warn('[bootstrap] Background data refresh failed:', error.message);
    });
})();

// Notification Poll
const notificationSignature = () =>
    state.notifications.slice(0, 5).map(n => n.id).join('|') + ':' + (state.notificationUnread || 0);
let __lastNotifSig = notificationSignature();

setInterval(() => {
    if (!document.hidden && state.auth) {
        loadNotifications().then(() => {
            const sig = notificationSignature();
            const changed = sig !== __lastNotifSig;
            __lastNotifSig = sig;
            const notificationButton = document.querySelector('.top-right [data-action="dd-notif"]');
            const badge = notificationButton?.querySelector('.dot');
            const shouldHave = (state.notificationUnread || 0) > 0;
            if (shouldHave && !badge) {
                const dot = document.createElement('span');
                dot.className = 'dot';
                notificationButton?.appendChild(dot);
            } else if (!shouldHave && badge) {
                badge.remove();
            }
            if (changed && location.hash.replace(/^#\/?/, '').split('/')[0] === 'notifications') render();
        });
    }
}, 30000);