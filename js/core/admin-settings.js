import { state, save } from './state.js';

export async function loadPublishedAdminSettings() {
    const api = window.API?.siteSettings;
    if (!api?.getContactForm || !api?.getEmailTemplates) return;

    const [contactForm, emailTemplates] = await Promise.all([
        api.getContactForm().catch(error => {
            console.warn('[contact form] load failed:', error.message);
            return null;
        }),
        api.getEmailTemplates().catch(error => {
            console.warn('[email templates] load failed:', error.message);
            return null;
        }),
    ]);

    if (contactForm?.data?.form) state.contact.form = contactForm.data.form;
    if (Array.isArray(emailTemplates?.data?.emails)) state.settings.emails = emailTemplates.data.emails;
    save();
}
