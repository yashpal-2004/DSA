export const SEVENTY_FIVE_DAY_SECTIONS = [
  { title: 'Arrays and Hashing', items: [
    ['Kadane’s Algorithm', 'Core'], ['3 Sum', 'Core'], ['Longest Consecutive Sequence in an Array', 'Core'], ['Count subarrays with given sum', 'Core'], ['Majority Element-II', 'Core'], ['Next Permutation', 'Core'], ['Maximum Product Subarray in an Array', 'Core'], ['Count subarrays with given xor K', 'Pro'], ['Count Inversions', 'Pro']
  ]},
  { title: 'Binary Search and Search on Answer', items: [
    ['Search in rotated sorted array-I', 'Core'], ['Koko eating bananas', 'Pro'], ['Aggressive Cows', 'Pro'], ['Split array - largest sum', 'Pro'], ['Median of 2 sorted arrays', 'Pro']
  ]},
  { title: 'Sliding Window and Two Pointers', items: [
    ['Longest Substring Without Repeating Characters', 'Core'], ['Longest Substring With At Most K Distinct Characters', 'Pro'], ['Longest Repeating Character Replacement', 'Pro'], ['Binary Subarrays With Sum', 'Core'], ['Minimum Window Substring', 'Pro']
  ]},
  { title: 'Linked Lists', items: [
    ['Remove Nth node from the back of the LL', 'Core'], ['Find the starting point in LL', 'Core'], ['Add two numbers in Linked List', 'Core'], ['Clone a LL with random and next pointer', 'Pro'], ['Flattening of LL', 'Pro'], ['Reverse LL in group of given size K', 'Pro']
  ]},
  { title: 'Stacks, Queues, Heaps and Caches', items: [
    ['K-th Largest element in an array', 'Pro'], ['Asteroid Collision', 'Core'], ['Sum of Subarray Minimums', 'Core'], ['LRU Cache', 'Pro'], ['Sliding Window Maximum', 'Pro'], ['Trapping Rainwater', 'Pro'], ['Largest rectangle in a histogram', 'Pro'], ['LFU Cache', 'Pro']
  ]},
  { title: 'Greedy and Intervals', items: [['Non-overlapping Intervals', 'Core'], ['Candy', 'Pro']]},
  { title: 'Binary Trees and BST', items: [
    ['Diameter of Binary Tree', 'Core'], ['Lowest Common Ancestor in BT', 'Pro'], ['Check if a tree is a BST or not', 'Core'], ['Construct a BT from Preorder and Inorder', 'Core'], ['Correct BST with two nodes swapped', 'Pro'], ['Maximum path sum', 'Pro'], ['Vertical Order Traversal', 'Pro'], ['Minimum time taken to burn the BT from a given Node', 'Pro'], ['Serialize and De-serialize BT', 'Pro']
  ]},
  { title: 'Recursion, Backtracking and Tries', items: [
    ['Combination Sum', 'Core'], ['Palindrome partitioning', 'Pro'], ['Word Search', 'Pro'], ['Maximum XOR of two numbers in an array', 'Core'], ['Trie Implementation and Advanced Operations', 'Core'], ['N Queen', 'Pro'], ['Sudoku Solver', 'Pro']
  ]},
  { title: 'Graphs, Shortest Paths and DSU', items: [
    ['Number of islands', 'Core'], ['Rotten Oranges', 'Core'], ['Bipartite graph', 'Core'], ['Course Schedule II', 'Pro'], ["Dijkstra's algorithm", 'Core'], ['Accounts merge', 'Core'], ['Shortest Distance in a Binary Maze', 'Core'], ['Cheapest flight within K stops', 'Pro'], ['Find the MST weight', 'Core'], ['Making a large island', 'Pro'], ['Bridges in graph', 'Pro'], ['Word ladder II', 'Pro']
  ]},
  { title: 'Dynamic Programming', items: [
    ['House robber', 'Core'], ['Longest Increasing Subsequence', 'Core'], ['0 and 1 Knapsack', 'Core'], ['Minimum coins', 'Core'], ['Longest common subsequence', 'Core'], ['Edit distance', 'Pro'], ['Best time to buy and sell stock III', 'Pro'], ['Distinct subsequences', 'Pro'], ['Cherry pickup II', 'Pro'], ['Burst balloons', 'Pro']
  ]},
  { title: 'String Matching', items: [['Shortest Palindrome', 'Pro']]},
  { title: 'Number Theory', items: [['Count primes in range L to R', 'Pro']]}
].map(section => ({
  ...section,
  items: section.items.map(([title, level]) => ({ title, level }))
}));
