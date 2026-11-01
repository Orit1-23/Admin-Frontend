// js/features/notifications.js - PAGES['notifications']
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, ago } from '../core/utils.js';
import { card } from '../components/ui-builder.js';

PAGES['notifications']=()=>{
    const st = Object.assign({filter:'all', q:''}, window.__nf || {});
    let list = state.notifications;
    if (st.filter === 'unread') list = list.filter(n => !n.read);
    if (st.filter === 'orders') list = list.filter(n => String(n.type||'') === 'booking' || String(n.type||'') === 'status_change');
    if (st.filter === 'system') list = list.filter(n => String(n.type||'') !== 'booking' && String(n.type||'') !== 'status_change');
    if (st.q) list = list.filter(n =>
        String(n.msg || '').toLowerCase().includes(st.q.toLowerCase()) ||
        String(n.title || '').toLowerCase().includes(st.q.toLowerCase()) ||
        String(n.type || '').toLowerCase().includes(st.q.toLowerCase())
    );

    const unreadCount = state.notifications.filter(n => !n.read).length;

    const tabBtn = (val, label) => {
        const active = st.filter === val;
        return '<button class="btn sm '+ (active?'primary':'') +'" data-action="notif-filter" data-filter="'+val+'">'+esc(label)+'</button>';
    };

    const toolbar = '<div class="toolbar" style="margin-bottom:14px">'+
        tabBtn('all','All')+
        tabBtn('unread','Unread')+
        tabBtn('orders','Orders')+
        tabBtn('system','System')+
        '<input class="inp" placeholder="Search notifications…" value="'+esc(st.q)+'" data-nfilter="q" style="max-width:240px;margin-left:8px">'+
        '<div class="spacer"></div>'+
        '<span class="micro" style="margin-right:10px">'+unreadCount+' unread · '+state.notifications.length+' total</span>'+
        '<button class="btn sm" data-action="notif-all-read" '+(unreadCount===0?'disabled style="opacity:.5;pointer-events:none"':'')+'>'+ic('check')+'Mark All as Read</button>'+
    '</div>';

    const items = list.map(n=>{
        const typeChar = String(n.type || 'x')[0].toUpperCase();
        return '<div class="fi" style="opacity:'+(n.read?'.6':'1')+';cursor:pointer" data-action="notif-open" data-id="'+n.id+'" data-link="'+esc(n.link||'')+'">'+
            '<div class="fic">'+esc(typeChar)+'</div>'+
            '<div style="flex:1;min-width:0">'+
                '<div>'+esc(n.msg || n.title || '')+'</div>'+
                '<div class="t">'+ago(n.at)+' · '+esc(n.type||'system')+'</div>'+
            '</div>'+
            '<div class="row-actions" onclick="event.stopPropagation()">'+
                (n.read?'':'<button class="mini" title="Mark as read" data-action="notif-read" data-id="'+n.id+'">'+ic('check')+'</button>')+
                '<button class="mini danger" title="Delete" data-action="notif-del" data-id="'+n.id+'">'+ic('trash')+'</button>'+
            '</div>'+
        '</div>';
    }).join('') || '<div class="empty">'+(st.unreadOnly?'No unread notifications.':'No notifications yet.')+'</div>';

    return '<div class="grid" style="grid-template-columns:1fr">'+
        card('Notification Center', toolbar+'<div class="feed">'+items+'</div>')+
    '</div>';
};
