import { $, $$, esc, uid, getOptimizedImageUrl } from '../core/utils.js';
import { state, save } from '../core/state.js';

export function openModal(html, wide) {
    $('#modalRoot').innerHTML = '<div class="modal-back"><div class="modal' + (wide ? ' wide' : '') + '">' + html + '</div></div>';
}

export function closeModal() {
    if (window.OritPlayer && window.OritPlayer.isActive()) { try { window.OritPlayer.destroy(); } catch (e) {} }
    if (state.academy) state.academy.pendingCourseId = null;
    $('#modalRoot').innerHTML = '';
}

export function openPicker() {
    const pickingImage = typeof state.mediaTarget === 'string' && state.mediaTarget.indexOf('mi_') === 0;
    const mediaItems = pickingImage ? state.media.filter(m => m.type === 'image' && m.url) : state.media.filter(m => m.url);
    const failedUploads = state.media.filter(m => m.uploadError).map(m => '<div class="note danger" style="margin-top:8px">' + esc(m.name) + ': ' + esc(m.uploadError) + '</div>').join('');
    $('#pickerRoot').innerHTML = '<div class="picker-back"><div class="picker-panel"><div class="modal-h"><h3>Media Library</h3><div class="card-actions"><button class="btn sm" data-action="media-upload">' + 'Upload' + '</button><button class="mini" data-action="picker-close">✕</button></div></div><div class="modal-b"><div class="picker-grid">' + mediaItems.map(m => '<div class="pg" data-action="media-select" data-url="' + esc(m.url) + '" data-media-id="' + esc(m.id || '') + '"><img src="' + esc(getOptimizedImageUrl(m.url, 200)) + '" alt=""><span>' + esc(m.name) + '</span></div>').join('') + '</div>' + failedUploads + '<div class="help" style="margin-top:10px">' + (state.mediaTarget === 'mi_image' ? 'Choose or upload a logo image.' : 'Click an image to insert it into the open form or slot.') + '</div></div></div></div>';
}

export function closePicker() {
    $('#pickerRoot').innerHTML = '';
}

export const pickerState = {
    setMediaTarget: (val) => { state.mediaTarget = val; },
    setGalleryTarget: (val) => { state.galleryTarget = val; },
    getMediaTarget: () => state.mediaTarget,
    getGalleryTarget: () => state.galleryTarget,
    setMediaImagesOnly: (val) => { state.mediaImagesOnly = val; },
    getMediaImagesOnly: () => state.mediaImagesOnly
};