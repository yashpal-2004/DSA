import { videosData } from './a2zData.js';
import { getLeetCodeIds, getLeetCodeNumber } from './a2zLeetcodeMap.js';

const QUESTION_DETAILS = {
    63: ['Unique Paths II', 'dp', 'Medium'],
    64: ['Minimum Path Sum', 'dp', 'Medium'],
    74: ['Search a 2D Matrix', 'matrix', 'Medium'],
    81: ['Search in Rotated Sorted Array II', 'binary-search', 'Medium'],
    99: ['Recover Binary Search Tree', 'trees', 'Medium'],
    118: ["Pascal's Triangle", 'array', 'Easy'],
    120: ['Triangle', 'dp', 'Medium'],
    124: ['Binary Tree Maximum Path Sum', 'trees', 'Hard'],
    126: ['Word Ladder II', 'graph', 'Hard'],
    162: ['Find Peak Element', 'binary-search', 'Medium'],
    214: ['Shortest Palindrome', 'string', 'Hard'],
    222: ['Count Complete Tree Nodes', 'trees', 'Easy'],
    277: ['Find the Celebrity', 'stacks', 'Medium'],
    305: ['Number of Islands II', 'graph', 'Hard'],
    309: ['Best Time to Buy and Sell Stock with Cooldown', 'dp', 'Medium'],
    340: ['Longest Substring with At Most K Distinct Characters', 'sliding-window', 'Medium'],
    368: ['Largest Divisible Subset', 'dp', 'Medium'],
    403: ['Frog Jump', 'dp', 'Hard'],
    424: ['Longest Repeating Character Replacement', 'sliding-window', 'Medium'],
    455: ['Assign Cookies', 'greedy', 'Easy'],
    493: ['Reverse Pairs', 'array', 'Hard'],
    542: ['01 Matrix', 'matrix', 'Medium'],
    545: ['Boundary of Binary Tree', 'trees', 'Hard'],
    583: ['Delete Operation for Two Strings', 'dp', 'Medium'],
    653: ['Two Sum IV - Input is a BST', 'trees', 'Easy'],
    662: ['Maximum Width of Binary Tree', 'trees', 'Medium'],
    678: ['Valid Parenthesis String', 'greedy', 'Medium'],
    701: ['Insert into a Binary Search Tree', 'trees', 'Medium'],
    714: ['Best Time to Buy and Sell Stock with Transaction Fee', 'dp', 'Medium'],
    721: ['Accounts Merge', 'graph', 'Medium'],
    733: ['Flood Fill', 'matrix', 'Easy'],
    774: ['Minimize Max Distance to Gas Station', 'binary-search', 'Hard'],
    827: ['Making A Large Island', 'graph', 'Hard'],
    860: ['Lemonade Change', 'greedy', 'Easy'],
    875: ['Koko Eating Bananas', 'binary-search', 'Medium'],
    901: ['Online Stock Span', 'stacks', 'Medium'],
    904: ['Fruit Into Baskets', 'sliding-window', 'Medium'],
    907: ['Sum of Subarray Minimums', 'stacks', 'Medium'],
    947: ['Most Stones Removed with Same Row or Column', 'graph', 'Medium'],
    992: ['Subarrays with K Different Integers', 'sliding-window', 'Hard'],
    1004: ['Max Consecutive Ones III', 'sliding-window', 'Medium'],
    1043: ['Partition Array for Maximum Sum', 'dp', 'Hard'],
    1048: ['Longest String Chain', 'dp', 'Medium'],
    1092: ['Shortest Common Supersequence', 'dp', 'Hard'],
    1248: ['Count Number of Nice Subarrays', 'sliding-window', 'Medium'],
    1277: ['Count Square Submatrices with All Ones', 'matrix', 'Medium'],
    1319: ['Number of Operations to Make Network Connected', 'graph', 'Medium'],
    1358: ['Number of Substrings Containing All Three Characters', 'sliding-window', 'Medium'],
    1423: ['Maximum Points You Can Obtain from Cards', 'sliding-window', 'Medium'],
    1463: ['Cherry Pickup II', 'dp', 'Hard'],
    1472: ['Design Browser History', 'oops', 'Medium'],
    1539: ['Kth Missing Positive Number', 'binary-search', 'Easy'],
    1547: ['Minimum Cost to Cut a Stick', 'dp', 'Hard'],
    1901: ['Find a Peak Element II', 'binary-search', 'Hard'],
    2104: ['Sum of Subarray Ranges', 'stacks', 'Medium'],
    2385: ['Amount of Time for Binary Tree to Be Infected', 'trees', 'Medium']
};

// Entries without an explicit override use their canonical LeetCode slug for
// the title and their A2Z section for the main-sheet topic.
const TOPIC_BY_CATEGORY = {
    'Arrays': 'array',
    'Hashing': 'dictionary',
    'Sorting': 'sorting',
    'Linked List': 'linked-list',
    'Sliding Window': 'sliding-window',
    'Greedy': 'greedy',
    'Trees & BST': 'trees',
    'Graphs': 'graph',
    'Dynamic Programming': 'dp',
    'Maths': 'prime-numbers',
    'Stack & Queue': 'stacks',
    'Recursion': 'recursion',
    'Basics & STL': 'array'
};

function getA2ZCategory(title) {
    const value = title.toLowerCase();
    if (value.includes('recursion') || value.includes('re ')) return 'Recursion';
    if (value.includes('hashing') || value.includes('maps')) return 'Hashing';
    if (value.includes('sorting') || value.includes('sort ')) return 'Sorting';
    if (value.includes('linkedlist') || value.includes(' ll') || value.includes('dll') || value.includes('linked list')) return 'Linked List';
    if (value.includes('stack') || value.includes('queue') || value.includes('parenthes') || value.includes('postfix') || value.includes('infix')) return 'Stack & Queue';
    if (value.includes('tree') || value.includes('bst') || value.includes('preorder') || value.includes('inorder') || value.includes('postorder')) return 'Trees & BST';
    if (value.includes('graph') || value.includes('bfs') || value.includes('dfs') || value.includes('dijkstra') || value.includes('kruskal') || value.includes('topological') || value.includes('provinces') || value.includes('islands') || value.includes('word ladder') || value.includes('safe states')) return 'Graphs';
    if (value.includes('dp ') || value.includes('dynamic programming') || value.includes('knapsack') || value.includes('lcs') || value.includes('subsequence') || value.includes('stairs') || value.includes('frog jump') || value.includes('house robber') || value.includes("ninja's training") || value.includes('grid') || value.includes('triangle') || value.includes('edit distance') || value.includes('stock') || value.includes('lis') || value.includes('mcm') || value.includes('stick') || value.includes('balloon') || value.includes('rectangle')) return 'Dynamic Programming';
    if (value.includes('sliding window') || value.includes('2 pointers') || value.includes('pointers') || value.includes('nice subarrays') || value.includes('substring')) return 'Sliding Window';
    if (value.includes('greedy') || value.includes('cookies') || value.includes('lemonade') || value.includes('jump game') || value.includes('sjf') || value.includes('sequencing') || value.includes('meeting') || value.includes('platforms') || value.includes('candy')) return 'Greedy';
    if (value.includes('maths') || value.includes('prime') || value.includes('divisors') || value.includes('sieve') || value.includes('exponentiation')) return 'Maths';
    if (value.includes('array') || value.includes('matrix') || value.includes('subarray')) return 'Arrays';
    return 'Basics & STL';
}

const TOPIC_OVERRIDES = {
    74: 'matrix', 120: 'dp', 214: 'string', 277: 'stacks', 305: 'graph',
    340: 'sliding-window', 368: 'dp', 403: 'dp', 455: 'greedy',
    493: 'array', 542: 'matrix', 545: 'trees', 583: 'dp', 653: 'trees',
    662: 'trees', 678: 'greedy', 701: 'trees', 714: 'dp', 721: 'graph',
    733: 'matrix', 774: 'binary-search', 827: 'graph', 860: 'greedy',
    875: 'binary-search', 901: 'stacks', 904: 'sliding-window', 907: 'stacks',
    63: 'dp', 64: 'dp', 947: 'graph', 992: 'sliding-window', 1004: 'sliding-window', 1043: 'dp',
    1048: 'dp', 1092: 'dp', 118: 'array', 1248: 'sliding-window',
    1277: 'matrix', 1319: 'graph', 1358: 'sliding-window', 1423: 'sliding-window',
    1463: 'dp', 1472: 'oops', 1539: 'binary-search', 1547: 'dp', 1901: 'binary-search',
    2104: 'stacks', 2385: 'trees'
};

const DIFFICULTY_OVERRIDES = {
    74: 'Medium', 81: 'Medium', 99: 'Medium', 118: 'Easy', 120: 'Medium', 124: 'Hard',
    126: 'Hard', 162: 'Medium', 214: 'Hard', 222: 'Easy', 277: 'Hard', 305: 'Hard',
    309: 'Medium', 340: 'Medium', 368: 'Medium', 403: 'Hard', 424: 'Medium',
    455: 'Easy', 493: 'Hard', 542: 'Medium', 545: 'Hard', 583: 'Medium',
    653: 'Easy', 662: 'Medium', 678: 'Medium', 701: 'Medium', 714: 'Medium',
    721: 'Medium', 733: 'Easy', 774: 'Hard', 827: 'Hard', 860: 'Easy', 875: 'Medium',
    901: 'Medium', 904: 'Medium', 907: 'Medium', 947: 'Medium', 992: 'Hard',
    1004: 'Medium', 1043: 'Hard', 1048: 'Medium', 1092: 'Hard',
    1248: 'Medium', 1277: 'Medium', 1319: 'Medium', 1358: 'Medium', 1423: 'Medium',
    1463: 'Hard', 1472: 'Medium', 1539: 'Easy', 1547: 'Hard',
    2104: 'Medium', 2385: 'Medium'
};

function titleFromSlug(slug, id) {
    const explicit = QUESTION_DETAILS[id]?.[0];
    if (explicit) return explicit;
    return String(slug || `LeetCode ${id}`).replace(/-/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase());
}

function topicForQuestion(id, title) {
    const explicit = QUESTION_DETAILS[id]?.[1] || TOPIC_OVERRIDES[id];
    if (explicit) return explicit;
    const category = getA2ZCategory(title);
    return TOPIC_BY_CATEGORY[category] || 'array';
}

export function mergeA2ZLeetCodeQuestions(topics) {
    const merged = topics.map(topic => ({ ...topic, questions: [...topic.questions] }));
    const topicById = new Map(merged.map(topic => [topic.id, topic]));
    const knownIds = new Set(merged.flatMap(topic => topic.questions.map(question => String(question.id))));
    const metadataById = new Map();

    videosData.forEach(video => {
        const mapping = getLeetCodeNumber(video.title);
        const ids = getLeetCodeIds(video.title);
        ids.forEach(id => {
            if (!metadataById.has(id)) metadataById.set(id, { id, slug: mapping?.slug, lessonTitle: video.title });
        });
    });

    metadataById.forEach(({ id, slug, lessonTitle }) => {
        if (knownIds.has(String(id))) return;
        const title = titleFromSlug(slug, id);
        const topicId = topicForQuestion(id, lessonTitle);
        const topic = topicById.get(topicId);
        if (!topic) return;
        topic.questions.push({
            id: Number(id),
            title,
            difficulty: QUESTION_DETAILS[id]?.[2] || DIFFICULTY_OVERRIDES[id] || 'Medium',
            leetcodeLink: `https://leetcode.com/problems/${slug}/`,
            solved: false,
            bookmarked: false,
            tag: 'A2Z'
        });
        knownIds.add(String(id));
    });

    return merged;
}
