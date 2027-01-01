import { submissionData } from '../data/submissions';
import { videosData } from '../data/a2zData';
import { getLeetCodeNumber } from '../data/a2zLeetcodeMap';
import { getQuestionIdentity, getUniqueQuestions } from './questionIdentity';
import { getStudyDateKey } from './studyDay';

const isCoreTopic = topic => !topic.id.startsWith('babbar') && topic.id !== 'leetcode-top-150-plus';

/** Canonical, deduplicated solve history used by every date-based question view. */
export function buildQuestionHistory(topics = [], a2zSubmissions = []) {
    const questions = getUniqueQuestions(topics.filter(isCoreTopic));
    const byIdentity = new Map(questions.map(question => [getQuestionIdentity(question, question.topicId), question]));
    const earliestA2zDateByQuestion = new Map();

    a2zSubmissions.forEach(submission => {
        const timestamp = Number(submission?.timestamp);
        if (!Number.isFinite(timestamp) || timestamp <= 0) return;
        const video = videosData.find(item => String(item.id) === String(submission.videoId));
        const id = getLeetCodeNumber(video?.title || '')?.num?.match(/\d+/)?.[0];
        if (!id || !byIdentity.has(`leetcode:${id}`)) return;
        const date = getStudyDateKey(new Date(timestamp));
        const previous = earliestA2zDateByQuestion.get(String(id));
        if (date && (!previous || date < previous)) earliestA2zDateByQuestion.set(String(id), date);
    });

    const history = [];
    const seen = new Set();
    for (const submission of submissionData) {
        if (submission.status !== 'Accepted') continue;
        const identity = `leetcode:${String(submission.id)}`;
        const question = byIdentity.get(identity);
        if (!question || seen.has(identity)) continue;
        const date = /^\d{4}-\d{2}-\d{2}$/.test(submission.date || '')
            ? submission.date : getStudyDateKey(new Date(submission.date));
        if (!date) continue;
        seen.add(identity);
        history.push({ identity, id: String(question.id), date, question });
    }

    for (const question of questions) {
        const identity = getQuestionIdentity(question, question.topicId);
        const timestamp = question.firstSolvedAt || question.solvedAt;
        // firstSolvedAt is retained when a checkbox is later cleared. Keep the
        // historical event so undoing a solve never erases the original date.
        if (seen.has(identity) || (!timestamp && !earliestA2zDateByQuestion.has(String(question.id)))) continue;
        const savedDate = timestamp ? getStudyDateKey(new Date(timestamp)) : '';
        const a2zDate = earliestA2zDateByQuestion.get(String(question.id)) || '';
        const date = savedDate && a2zDate ? (savedDate < a2zDate ? savedDate : a2zDate) : (savedDate || a2zDate);
        if (!date) continue;
        seen.add(identity);
        history.push({ identity, id: String(question.id), date, question });
    }
    return history;
}
