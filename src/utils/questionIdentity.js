/**
 * Canonical identity for a problem that can appear in more than one sheet.
 * LeetCode URLs/IDs are shared across the core sheet and the Top 150 sheet;
 * Babbar/GFG entries keep their own platform slug identity.
 */
export function getQuestionIdentity(question, topicId = '') {
    const link = question?.leetcodeLink || question?.url || '';
    const isBabbar = /^babbar(?:-|$)/i.test(topicId);
    if (link) {
        try {
            const url = new URL(link);
            const slug = url.pathname.match(/\/problems\/([^/]+)/i)?.[1];
            if (isBabbar && slug && /(^|\.)geeksforgeeks\.org$/i.test(url.hostname)) return `gfg:${slug.toLowerCase()}`;
            if (!isBabbar && slug && /(^|\.)leetcode\.com$/i.test(url.hostname)) {
                const id = String(question?.id ?? '');
                return /^\d+$/.test(id) ? `leetcode:${id}` : `leetcode:${slug.toLowerCase()}`;
            }
        } catch {
            // Fall through to the stable sheet ID when a saved URL is malformed.
        }
    }

    const id = String(question?.id ?? '');
    if (isBabbar) return `sheet:${topicId}:${id}`;
    if (/^\d+$/.test(id)) return `leetcode:${id}`;
    return `sheet:${topicId}:${id}`;
}

export function syncSolvedAcrossIdentities(topics) {
    const solvedByIdentity = new Map();
    const firstSolvedByIdentity = new Map();
    for (const topic of topics) {
        for (const question of topic.questions || []) {
            const identity = getQuestionIdentity(question, topic.id);
            const firstSolvedAt = question.firstSolvedAt || question.solvedAt || null;
            if (firstSolvedAt) {
                const savedAt = new Date(firstSolvedAt).getTime();
                const current = firstSolvedByIdentity.get(identity);
                if (!current || savedAt < current.savedAt) {
                    firstSolvedByIdentity.set(identity, { savedAt, value: firstSolvedAt });
                }
            }
            if (!question.solved) continue;
            const solvedAt = question.firstSolvedAt || question.solvedAt || null;
            const savedAt = solvedAt ? new Date(solvedAt).getTime() : 0;
            const current = solvedByIdentity.get(identity);
            if (!current || savedAt > current.savedAt) {
                solvedByIdentity.set(identity, { solvedAt: savedAt, value: solvedAt });
            }
        }
    }

    return topics.map(topic => {
        let changed = false;
        const questions = (topic.questions || []).map(question => {
            const identity = getQuestionIdentity(question, topic.id);
            const solvedMatch = solvedByIdentity.get(identity);
            const firstSolvedAt = firstSolvedByIdentity.get(identity)?.value || question.firstSolvedAt || question.solvedAt || null;
            const solved = Boolean(solvedMatch);
            const solvedAt = solved ? (firstSolvedAt || solvedMatch.value) : null;
            if (Boolean(question.solved) === solved && question.solvedAt === solvedAt && question.firstSolvedAt === firstSolvedAt) return question;
            changed = true;
            return { ...question, solved, solvedAt, firstSolvedAt };
        });
        return changed ? { ...topic, questions } : topic;
    });
}

export function getUniqueQuestions(topics) {
    const unique = new Map();
    for (const topic of topics) {
        for (const question of topic.questions || []) {
            const identity = getQuestionIdentity(question, topic.id);
            const current = unique.get(identity);
            if (!current || (question.solved && !current.solved)) {
                unique.set(identity, { ...question, topicId: topic.id, topicName: topic.topicName });
            }
        }
    }
    return [...unique.values()];
}
