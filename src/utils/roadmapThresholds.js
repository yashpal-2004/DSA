import { TOPIC_TIERS } from '../data/topicTiers';

export const THRESHOLD_KEY = 'dsa-roadmap-thresholds-v1';
export const DEFAULT_THRESHOLD = 75;

export function getDefaultThreshold(topicId) {
    return TOPIC_TIERS.find(tier => tier.topicIds.includes(topicId))?.defaultThreshold ?? DEFAULT_THRESHOLD;
}

export function readThresholds() {
    try {
        const saved = JSON.parse(localStorage.getItem(THRESHOLD_KEY) || '{}');
        return Object.fromEntries(Object.entries(saved).filter(([, value]) =>
            Number.isInteger(value) && value >= 1 && value <= 100
        ));
    } catch {
        return {};
    }
}

export function saveThresholds(thresholds) {
    try {
        localStorage.setItem(THRESHOLD_KEY, JSON.stringify(thresholds));
        window.dispatchEvent(new Event('roadmap-thresholds-changed'));
    } catch {
        // The browser may block persistent storage.
    }
}
