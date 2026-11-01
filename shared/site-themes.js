export const SITE_THEMES = [
    {
        id: 'signature',
        name: 'ORIT Signature',
        description: 'Midnight navy with warm gold accents.',
        accent: '#C18D51',
        accentRgb: '193 141 81',
        accentSoft: '#D19D61',
        background: '#050A14',
        surface: '#0A101C',
        surfaceRaised: '#0A1220',
        accentContrast: '#050A14',
        text: '#F8F9FA',
        mutedText: '#9CA3AF'
    },
    {
        id: 'emerald',
        name: 'Emerald Noir',
        description: 'Deep charcoal with refined emerald accents.',
        accent: '#34D399',
        accentRgb: '52 211 153',
        accentSoft: '#6EE7B7',
        background: '#07120F',
        surface: '#0C1C17',
        surfaceRaised: '#10251E',
        accentContrast: '#062016',
        text: '#F8F9FA',
        mutedText: '#A7B5AE'
    },
    {
        id: 'sapphire',
        name: 'Sapphire Night',
        description: 'Inky blue with bright sapphire accents.',
        accent: '#60A5FA',
        accentRgb: '96 165 250',
        accentSoft: '#93C5FD',
        background: '#07101F',
        surface: '#0C192B',
        surfaceRaised: '#10233A',
        accentContrast: '#07101F',
        text: '#F8F9FA',
        mutedText: '#A8B5C7'
    },
    {
        id: 'rose',
        name: 'Modern Ivory',
        description: 'Bright ivory with crisp black accents.',
        accent: '#090909',
        accentRgb: '9 9 9',
        accentSoft: '#303030',
        background: '#F6F8F5',
        surface: '#FFFFFF',
        surfaceRaised: '#EEF2EF',
        accentContrast: '#FFFFFF',
        text: '#111827',
        mutedText: '#59636E'
    }
];

export function getSiteTheme(themeId) {
    return SITE_THEMES.find(theme => theme.id === themeId) || SITE_THEMES[0];
}
