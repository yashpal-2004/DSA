export const STUDY_TARGET_DATE = new Date(2027, 1, 28, 23, 59, 59);
export const STUDY_TARGET_LABEL = '28 Feb 2027';

export const STUDY_TARGET_STORAGE_KEY = 'algoatlas-study-target-date';
export const STUDY_TARGET_CHANGED_EVENT = 'algoatlas-study-target-date-changed';

export function dateToInputValue(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function readStudyTargetDate() {
    const saved = window.localStorage.getItem(STUDY_TARGET_STORAGE_KEY);
    if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) {
        const [year, month, day] = saved.split('-').map(Number);
        const parsed = new Date(year, month - 1, day, 23, 59, 59, 999);
        if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date(STUDY_TARGET_DATE);
}

export function formatStudyTargetLabel(date) {
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function saveStudyTargetDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(year, month - 1, day, 23, 59, 59, 999);
    if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) return false;
    window.localStorage.setItem(STUDY_TARGET_STORAGE_KEY, value);
    window.dispatchEvent(new CustomEvent(STUDY_TARGET_CHANGED_EVENT, { detail: value }));
    return true;
}
