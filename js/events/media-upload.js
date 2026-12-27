// js/events/media-upload.js - #mediaUpload change handler (uploads)
// (split from the original Admin-Frontend/js/script.js - logic unchanged)
import { $, $$, esc, uid, toast, log, notify } from '../core/utils.js';
import { state, save } from '../core/state.js';
import { render } from '../core/router.js';
import { openPicker, closePicker } from '../components/modal.js';
import { mediaFolderOptionsHtml } from '../features/media.js';

$('#mediaUpload').addEventListener('change', async e => {
    const files = [...e.target.files];
    if (!files.length) return;
    if (state.mediaImagesOnly && files.some(file => !file.type.startsWith('image/'))) {
        toast('Logo uploads must be image files.', 'err');
        e.target.value = '';
        return;
    }
    const maxUploadSize = 30 * 1024 * 1024;
    const oversizedFiles = files.filter(file => file.size > maxUploadSize);
    if (oversizedFiles.length) {
        toast('Each file must be 30 MB or smaller: ' + oversizedFiles.map(f => f.name).join(', '), 'err');
        e.target.value = '';
        return;
    }

        // Optional alt text + folder — applied to all files in this batch
    const uploadMeta = await new Promise(resolve => {
        const wrapper = document.createElement('div');
        wrapper.className = 'modal-back';
        wrapper.style.zIndex = '210';
        wrapper.innerHTML = '<div class="modal" style="max-width:480px">' +
            '<div class="modal-h"><h3>Upload ' + files.length + ' file' + (files.length === 1 ? '' : 's') + '</h3></div>' +
            '<div class="modal-b">' +
                '<div class="field"><label>Folder</label>' +
                '<select class="inp" id="__folderSelect">' + mediaFolderOptionsHtml('media') + '</select>' +
                '<div class="help" style="font-size:11.5px;color:var(--mut2)">Optional. Organize files into folders. Old files stay under General.</div></div>' +
                '<div class="field"><label>Alt text (optional — good for SEO)</label>' +
                '<input class="inp" id="__altPrompt" placeholder="e.g. Wedding portrait at Bole studio" maxlength="200">' +
                '<div class="help" style="font-size:11.5px;color:var(--mut2)">Applies to all files in this batch. You can edit it later per file from the media library.</div></div>' +
            '</div>' +
            '<div class="modal-f" style="justify-content:flex-end;gap:10px">' +
                '<button class="btn" id="__altSkip">Skip</button>' +
                '<button class="btn primary" id="__altConfirm">Upload</button>' +
            '</div>' +
        '</div>';
        document.body.appendChild(wrapper);
        const input = wrapper.querySelector('#__altPrompt');
        const folderSel = wrapper.querySelector('#__folderSelect');
        setTimeout(() => input.focus(), 30);
        const done = (meta) => { wrapper.remove(); resolve(meta); };
        const meta = () => ({ alt: input.value.trim(), folder: folderSel.value });
        wrapper.querySelector('#__altSkip').onclick = () => done({ alt: '', folder: 'media' });
        wrapper.querySelector('#__altConfirm').onclick = () => done(meta());
        input.addEventListener('keydown', ev => {
            if (ev.key === 'Enter') { ev.preventDefault(); done(meta()); }
            if (ev.key === 'Escape') { ev.preventDefault(); done({ alt: '', folder: 'media' }); }
        });
        folderSel.addEventListener('keydown', ev => {
            if (ev.key === 'Enter') { ev.preventDefault(); done(meta()); }
            if (ev.key === 'Escape') { ev.preventDefault(); done({ alt: '', folder: 'media' }); }
        });
    });
    const altText = uploadMeta.alt;
    const pickedFolder = uploadMeta.folder;

    const isLogoUpload = state.mediaImagesOnly && state.mediaTarget === 'mi_image';
    let uploadedCount = 0;
    let failedCount = 0;
    let selectedLogoImage = false;

    for (const file of files) {
        const isImg = file.type.startsWith('image');
        const isVid = file.type.startsWith('video');
        const type = isImg ? 'image' : isVid ? 'video' : 'file';
        const sizeLabel = Math.round(file.size / 1024) + ' KB';

        const placeholder = {
            id: uid(),
            name: file.name,
            key: '',
            url: '',
            type,
            size: sizeLabel,
            alt: altText,
            tags: 'new',
            uploading: true,
            uploadProgress: 0,
            uploadStatus: 'Preparing...',
            at: new Date().toISOString()
        };
        state.media.unshift(placeholder);
        render();

        try {
            const dataUrl = await new Promise((resolve, reject) => {
                const r = new FileReader();
                r.onload = ev => resolve(ev.target.result);
                r.onerror = reject;
                r.onprogress = ev => {
                    if (!ev.lengthComputable) return;
                    const progress = Math.max(1, Math.min(9, Math.round((ev.loaded / ev.total) * 9)));
                    placeholder.uploadProgress = progress;
                    placeholder.uploadStatus = 'Reading file...';
                    updateUploadCard(placeholder);
                };
                r.readAsDataURL(file);
            });

            placeholder.uploadProgress = 10;
            placeholder.uploadStatus = 'Uploading...';
            updateUploadCard(placeholder);
            const res = await window.API.media.upload(
                dataUrl,
                file.name,
                file.type || 'application/octet-stream',
                pickedFolder,
                altText || undefined,
                (progress, status) => {
                    placeholder.uploadProgress = progress;
                    placeholder.uploadStatus = status;
                    updateUploadCard(placeholder);
                }
            );
            const uploaded = res?.data || {};
            const m = uploaded.media || {};
            const uploadedUrl = uploaded.url || m.url;
            if (!uploadedUrl) throw new Error('The server did not return an image URL.');

            const idx = state.media.findIndex(x => x.id === placeholder.id);
            if (idx > -1) {
                state.media[idx] = {
                    id: m.id || placeholder.id,
                    _backendId: m.id,
                    key: m.key || uploaded.key || '',
                    name: uploaded.filename || m.filename || file.name,
                    url: uploadedUrl,
                    type,
                    size: sizeLabel,
                    alt: m.alt_text || altText || '',
                    tags: 'new',
                    at: m.uploaded_at || new Date().toISOString(),
                    uploadError: ''
                };
            }

            uploadedCount++;
            state.settings.logs.uploads.unshift({
                id: uid(),
                who: state.auth ? state.auth.name : 'admin',
                file: file.name,
                size: sizeLabel,
                at: new Date().toISOString()
            });
            console.log('[media upload] ✅ Uploaded to R2:', uploadedUrl);

            if (state.mediaTarget && !selectedLogoImage) {
                const imageInput = document.getElementById(state.mediaTarget);
                if (imageInput) {
                    imageInput.value = uploadedUrl;
                    const preview = imageInput.closest('.media-input')?.querySelector('.media-prev');
                    if (preview) {
                        preview.src = uploadedUrl;
                        preview.style.display = '';
                    }
                    selectedLogoImage = true;
                    state.mediaTarget = null;
                    state.mediaImagesOnly = false;
                    closePicker();
                } else {
                    // Target input no longer exists (modal was closed or replaced).
                    // Clear state so subsequent clicks don't silently fail against a dead ID.
                    console.warn('[picker] target input missing:', state.mediaTarget);
                    toast('Uploaded, but the target field is no longer available. Copy the URL from the library.', 'warn');
                    state.mediaTarget = null;
                    state.mediaImagesOnly = false;
                    selectedLogoImage = true;
                }
            }

        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            console.error('[media upload] ⚠️ Failed:', message);
            const failedItem = state.media.find(item => item.id === placeholder.id);
            if (failedItem) {
                failedItem.uploading = false;
                failedItem.uploadError = message;
            }
            failedCount++;
        }
    }

    if (uploadedCount) {
        log('uploaded ' + uploadedCount + ' file(s)', 'media');
        notify('system', 'New upload: ' + uploadedCount + ' file(s)');
    }
    save();
    if ($('#pickerRoot').innerHTML && !selectedLogoImage) openPicker();
    else state.mediaImagesOnly = false;
    render();
    if (failedCount) {
        toast(uploadedCount
            ? uploadedCount + ' uploaded; ' + failedCount + ' failed. See the Media Library for details.'
            : 'Upload failed. The selected file is retained in the Media Library with the error.',
        'err');
    } else if (uploadedCount) {
        toast(isLogoUpload && selectedLogoImage ? 'Logo image uploaded and selected' : uploadedCount + ' file(s) uploaded');
    }
    e.target.value = '';
});

function updateUploadCard(item) {
    const card = [...document.querySelectorAll('.media-card')].find(el => el.dataset.id === item.id);
    if (!card) return;
    const progress = Math.max(0, Math.min(100, Number(item.uploadProgress) || 0));
    const status = card.querySelector('.media-upload-progress-head span');
    const percent = card.querySelector('.media-upload-progress-head b');
    const fill = card.querySelector('.media-upload-track span');
    const track = card.querySelector('.media-upload-track');
    if (status) status.textContent = item.uploadStatus || 'Uploading...';
    if (percent) percent.textContent = progress + '%';
    if (fill) fill.style.width = progress + '%';
    if (track) track.setAttribute('aria-valuenow', String(progress));
}
