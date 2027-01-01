export const TOPIC_TIERS = [
    {
        id: 'basic',
        title: 'Basic',
        salary: '₹4–6 LPA',
        defaultThreshold: 80,
        readinessTarget: 80,
        description: 'Core patterns and fundamentals for entry level DSA rounds.',
        companies: [
            { name: 'TCS', pay: '₹4.3 L median', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' },
            { name: 'Infosys', pay: '₹5 L median', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' },
            { name: 'Wipro', pay: '₹4.5 L median', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' }
        ],
        topicIds: ['array', 'string', 'sorting', 'dictionary', 'set', 'tuple', 'matrix', 'two-pointer', 'prefix-sum'],
        a2zCategories: ['Basics & STL', 'Maths', 'Hashing', 'Sorting', 'Arrays']
    },
    {
        id: 'intermediate',
        title: 'Intermediate',
        salary: '₹6–12 LPA',
        defaultThreshold: 70,
        readinessTarget: 70,
        description: 'Common interview structures and multi-step problem solving.',
        companies: [
            { name: 'Accenture', pay: '₹5.5–9.1 L typical', url: 'https://www.weekday.works/salary/what-salary-does-accenture-pay/software-engineer' },
            { name: 'TCS Digital / Prime', pay: '₹7–9+ L', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' },
            { name: 'Infosys DSE / SP L1', pay: '₹7–11 L', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' }
        ],
        topicIds: ['linked-list', 'binary-search', 'sliding-window', 'stacks', 'queues', 'trees', 'recursion', 'greedy', 'bit-manipulation', 'prime-numbers', 'oops'],
        a2zCategories: ['Recursion', 'Linked List', 'Sliding Window', 'Greedy', 'Stack & Queue', 'Trees & BST']
    },
    {
        id: 'advanced',
        title: 'Advanced',
        salary: '₹12+ LPA',
        defaultThreshold: 60,
        readinessTarget: 60,
        description: 'Higher complexity patterns used in advanced DSA interviews.',
        companies: [
            { name: 'Amazon', pay: '₹29.5 L+ reported', url: 'https://www.levels.fyi/companies/amazon/salaries/software-engineer/locations/india' },
            { name: 'Google', pay: '₹42 L L3 total comp', url: 'https://www.levels.fyi/companies/google/salaries/software-engineer/levels/l3/locations/india' },
            { name: 'Microsoft', pay: '₹26.9 L SDE total comp', url: 'https://www.levels.fyi/companies/microsoft/salaries/software-engineer/levels/sde/locations/india' }
        ],
        topicIds: ['backtracking', 'dp', 'trie', 'heaps', 'graph', 'topological-sort', 'shortest-paths'],
        a2zCategories: ['Graphs', 'Dynamic Programming']
    }
];
