import { videosData } from '../data/a2zData';
import { getLeetCodeIds } from '../data/a2zLeetcodeMap';

const videosByLeetCodeId = new Map();
videosData.forEach(video => {
    getLeetCodeIds(video.title).forEach(id => {
        const mapped = videosByLeetCodeId.get(String(id)) || [];
        mapped.push(video);
        videosByLeetCodeId.set(String(id), mapped);
    });
});

export function isA2ZMatch(id, topicId) {
    return !topicId?.startsWith('babbar') && topicId !== 'leetcode-top-150-plus' && videosByLeetCodeId.has(String(id));
}

export function findA2ZVideos(id, topicId) {
    if (!isA2ZMatch(id, topicId)) return [];
    return videosByLeetCodeId.get(String(id)) || [];
}

export function findA2ZVideo(id, topicId) {
    return findA2ZVideos(id, topicId)[0] || null;
}
