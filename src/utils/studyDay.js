// Study days run from 5:30 AM to 5:29 AM in the device's local time zone.
export function localDateKey(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')].join('-');
}

export function getStudyDateKey(value = new Date()) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '';
    if (date.getHours() * 60 + date.getMinutes() < 330) {
        date.setDate(date.getDate() - 1);
    }
    return localDateKey(date);
}
