// Summarize a question list in one pass.
export function getQuestionStats(questions) {
    const levels = {
        Easy: { solved: 0, total: 0 },
        Medium: { solved: 0, total: 0 },
        Hard: { solved: 0, total: 0 }
    };
    let total = 0;
    let solved = 0;
    for (const question of questions) {
        total++;
        if (question.solved) solved++;
        const level = levels[question.difficulty];
        if (level) {
            level.total++;
            if (question.solved) level.solved++;
        }
    }
    return { total, solved, levels, percent: total ? Math.round(solved / total * 100) : 0 };
}
