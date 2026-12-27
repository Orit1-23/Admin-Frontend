import { PAGES } from '../core/pages.js';
import { state } from '../core/state.js';
import { esc, ic, toast } from '../core/utils.js';
import { card, fieldInput } from '../components/ui-builder.js';
import { render } from '../core/router.js';

async function loadHeroSlides() {
    if (state.heroSlidesLoading) return;
    state.heroSlidesLoading = true;
    try {
        const response = await window.API.heroSlides.list();
        state.heroSlides = response?.data?.items || [];
    } catch (error) {
        toast(error.message || 'Failed to load hero slides');
        state.heroSlides = [];
    } finally {
        state.heroSlidesLoading = false;
        state.heroSlidesLoaded = true;
        render();
    }
}

PAGES['home/hero-slides'] = () => {
    if (!state.heroSlidesLoaded) {
        loadHeroSlides();
        return card('Hero Slides', '<div class="note">Loading hero slides…</div>');
    }

    const slides = [...(state.heroSlides || [])].sort((a, b) =>
        (Number(a.sort_order) - Number(b.sort_order)) || (Number(a.id) - Number(b.id)));
    const rows = slides.length ? slides.map((slide, index) => {
        const url = slide.media?.url || slide.image_url || '';
        return `<div class="card" style="display:grid;grid-template-columns:120px minmax(0,1fr) auto;align-items:center;gap:14px;margin-bottom:10px">
            ${url ? `<img src="${esc(url)}" alt="" style="width:120px;height:72px;object-fit:cover;border-radius:10px">` : '<div></div>'}
            <div><b>Slide ${index + 1}</b><div class="micro">${slide.is_active ? 'Active' : 'Inactive'} · Order ${slide.sort_order ?? index}</div></div>
            <div class="card-actions">
                <button class="mini" title="Move up" data-action="hero-slide-up" data-id="${slide.id}" ${index === 0 ? 'disabled' : ''}>${ic('caret-up')}</button>
                <button class="mini" title="Move down" data-action="hero-slide-down" data-id="${slide.id}" ${index === slides.length - 1 ? 'disabled' : ''}>${ic('caret-down')}</button>
                <label class="switch" title="Active"><input type="checkbox" data-action="hero-slide-toggle" data-id="${slide.id}" ${slide.is_active ? 'checked' : ''}><span></span></label>
                <button class="mini" title="Delete" data-action="hero-slide-delete" data-id="${slide.id}">${ic('trash')}</button>
            </div>
        </div>`;
    }).join('') : '<div class="empty">No hero slides yet.</div>';

    return '<div class="grid g2">' +
        card('Add Slide', `<form data-form="hero-slide">
            <div class="field"><label>Slide Image</label>${fieldInput({ k: 'image_url', t: 'media' }, '')}<input type="hidden" name="media_id" id="hero-slide-media-id"></div>
            <div class="field"><label>Sort Order</label><input class="inp" name="sort_order" type="number" value="${slides.length}"></div>
            <div class="field"><label><input type="checkbox" name="is_active" checked> Active</label></div>
            <button class="btn primary" type="submit">${ic('check')} Add Slide</button>
        </form>`) +
        card('Slides', rows) +
        '</div>';
};

document.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches('form[data-form="hero-slide"]')) return;
    event.preventDefault();
    const imageUrl = form.elements.image_url?.value?.trim();
    const mediaId = form.elements.media_id?.value ? Number(form.elements.media_id.value) : null;
    if (!mediaId && !imageUrl) {
        toast('Choose an image from Media Library');
        return;
    }
    try {
        await window.API.heroSlides.create({
            media_id: mediaId,
            image_url: imageUrl,
            sort_order: Number(form.elements.sort_order.value || 0),
            is_active: form.elements.is_active.checked,
        });
        state.heroSlidesLoaded = false;
        toast('Hero slide added');
        render();
    } catch (error) {
        toast(error.message || 'Failed to add hero slide');
    }
});

document.addEventListener('change', async event => {
    const control = event.target.closest('[data-action="hero-slide-toggle"]');
    if (!control) return;
    try {
        await window.API.heroSlides.update(control.dataset.id, { is_active: control.checked });
        state.heroSlidesLoaded = false;
        render();
    } catch (error) {
        toast(error.message || 'Failed to update hero slide');
    }
});

document.addEventListener('click', async event => {
    const action = event.target.closest('[data-action^="hero-slide-"]');
    if (!action) return;
    const id = action.dataset.id;
    const name = action.dataset.action;
    if (name === 'hero-slide-delete') {
        if (!confirm('Delete this hero slide?')) return;
        await window.API.heroSlides.remove(id);
        state.heroSlidesLoaded = false;
        toast('Hero slide deleted');
        render();
        return;
    }
    if (name !== 'hero-slide-up' && name !== 'hero-slide-down') return;
    const slides = [...(state.heroSlides || [])].sort((a, b) => (Number(a.sort_order) - Number(b.sort_order)) || (Number(a.id) - Number(b.id)));
    const index = slides.findIndex(slide => String(slide.id) === String(id));
    const swapIndex = name === 'hero-slide-up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= slides.length) return;
    [slides[index], slides[swapIndex]] = [slides[swapIndex], slides[index]];
    try {
        await Promise.all(slides.map((slide, order) => window.API.heroSlides.update(slide.id, { sort_order: order })));
        state.heroSlidesLoaded = false;
        toast('Hero slides reordered');
        render();
    } catch (error) {
        toast(error.message || 'Failed to reorder hero slides');
    }
});
