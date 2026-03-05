export interface Question {
  id: number
  text: string
  code?: string
  options: { label: string; value: string }[]
  correctAnswer: string
}

export const questions: Question[] = [
  {
    id: 1,
    text: "What is the output?",
    code: `int x = 5;\nprintf("%d", x++ + ++x);`,
    options: [
      { label: "A", value: "11" },
      { label: "B", value: "12" },
      { label: "C", value: "13" },
      { label: "D", value: "14" },
    ],
    correctAnswer: "12",
  },
  {
    id: 2,
    text: "What is the output?",
    code: `a = [1,2,3]\nb = a\nb.append(4)\nprint(len(a))`,
    options: [
      { label: "A", value: "3" },
      { label: "B", value: "4" },
      { label: "C", value: "Error" },
      { label: "D", value: "5" },
    ],
    correctAnswer: "4",
  },
  {
    id: 3,
    text: "What is the output?",
    code: `print(10 % 3)`,
    options: [
      { label: "A", value: "0" },
      { label: "B", value: "1" },
      { label: "C", value: "2" },
      { label: "D", value: "3" },
    ],
    correctAnswer: "1",
  },
  {
    id: 4,
    text: "What is the output?",
    code: `int x = 3;\nwhile(x > 0){\n  x--;\n}\nSystem.out.println(x);`,
    options: [
      { label: "A", value: "-1" },
      { label: "B", value: "0" },
      { label: "C", value: "1" },
      { label: "D", value: "Infinite loop" },
    ],
    correctAnswer: "0",
  },
  {
    id: 5,
    text: "What is the output?",
    code: `print(3 * 2 ** 3)`,
    options: [
      { label: "A", value: "24" },
      { label: "B", value: "18" },
      { label: "C", value: "12" },
      { label: "D", value: "9" },
    ],
    correctAnswer: "24",
  },
  {
    id: 6,
    text: "What does this logic calculate?",
    code: `count = 0\nwhile n > 0:\n  n = n // 2\n  count += 1`,
    options: [
      { label: "A", value: "Number of digits" },
      { label: "B", value: "Binary length" },
      { label: "C", value: "Square root" },
      { label: "D", value: "Log10" },
    ],
    correctAnswer: "Binary length",
  },
  {
    id: 7,
    text: "2, 6, 12, 20, 30, ?",
    options: [
      { label: "A", value: "36" },
      { label: "B", value: "40" },
      { label: "C", value: "42" },
      { label: "D", value: "48" },
    ],
    correctAnswer: "42",
  },
  {
    id: 8,
    text: "1 -> 1, 2 -> 4, 3 -> 9, 4 -> ?",
    options: [
      { label: "A", value: "12" },
      { label: "B", value: "14" },
      { label: "C", value: "16" },
      { label: "D", value: "18" },
    ],
    correctAnswer: "16",
  },
  {
    id: 9,
    text: "3, 6, 18, 72, ?",
    options: [
      { label: "A", value: "144" },
      { label: "B", value: "216" },
      { label: "C", value: "360" },
      { label: "D", value: "432" },
    ],
    correctAnswer: "360",
  },
  {
    id: 10,
    text: "CAT = 24, DOG = 26, BAT = ?",
    options: [
      { label: "A", value: "21" },
      { label: "B", value: "23" },
      { label: "C", value: "24" },
      { label: "D", value: "25" },
    ],
    correctAnswer: "23",
  },
  {
    id: 11,
    text: "1, 11, 21, 1211, 111221, ?",
    options: [
      { label: "A", value: "312211" },
      { label: "B", value: "311221" },
      { label: "C", value: "212211" },
      { label: "D", value: "321221" },
    ],
    correctAnswer: "312211",
  },
  {
    id: 12,
    text: "4, 9, 16, 25, ?",
    options: [
      { label: "A", value: "30" },
      { label: "B", value: "32" },
      { label: "C", value: "36" },
      { label: "D", value: "49" },
    ],
    correctAnswer: "36",
  },
  {
    id: 13,
    text: "What is wrong with this code?",
    code: `if(x = 5)`,
    options: [
      { label: "A", value: "Assignment instead of comparison" },
      { label: "B", value: "Syntax error" },
      { label: "C", value: "Infinite loop" },
      { label: "D", value: "Memory error" },
    ],
    correctAnswer: "Assignment instead of comparison",
  },
  {
    id: 14,
    text: "What is wrong? Array size = 5",
    code: `for(int i=0;i<=5;i++)\n  arr[i] = i;`,
    options: [
      { label: "A", value: "No error" },
      { label: "B", value: "Off-by-one error" },
      { label: "C", value: "Infinite loop" },
      { label: "D", value: "Overflow" },
    ],
    correctAnswer: "Off-by-one error",
  },
  {
    id: 15,
    text: "What is the output?",
    code: `int x;\nSystem.out.println(x);`,
    options: [
      { label: "A", value: "Prints 0" },
      { label: "B", value: "Prints null" },
      { label: "C", value: "Compile error" },
      { label: "D", value: "Runtime error" },
    ],
    correctAnswer: "Compile error",
  },
  {
    id: 16,
    text: "What is the issue with this recursive function?",
    code: `return n + f(n-1)`,
    options: [
      { label: "A", value: "Wrong operator" },
      { label: "B", value: "Infinite recursion" },
      { label: "C", value: "Missing return" },
      { label: "D", value: "Nothing" },
    ],
    correctAnswer: "Infinite recursion",
  },
  {
    id: 17,
    text: "Which data structure uses LIFO?",
    options: [
      { label: "A", value: "Queue" },
      { label: "B", value: "Stack" },
      { label: "C", value: "Heap" },
      { label: "D", value: "Tree" },
    ],
    correctAnswer: "Stack",
  },
  {
    id: 18,
    text: "Binary search complexity?",
    options: [
      { label: "A", value: "O(n)" },
      { label: "B", value: "O(log n)" },
      { label: "C", value: "O(n^2)" },
      { label: "D", value: "O(1)" },
    ],
    correctAnswer: "O(log n)",
  },
  {
    id: 19,
    text: "Which algorithm finds the shortest path?",
    options: [
      { label: "A", value: "DFS" },
      { label: "B", value: "BFS" },
      { label: "C", value: "Dijkstra" },
      { label: "D", value: "Linear search" },
    ],
    correctAnswer: "Dijkstra",
  },
  {
    id: 20,
    text: "Best structure for duplicate detection?",
    options: [
      { label: "A", value: "Array" },
      { label: "B", value: "Stack" },
      { label: "C", value: "HashSet" },
      { label: "D", value: "Queue" },
    ],
    correctAnswer: "HashSet",
  },
  {
    id: 21,
    text: "Worst case QuickSort complexity?",
    options: [
      { label: "A", value: "O(n)" },
      { label: "B", value: "O(n log n)" },
      { label: "C", value: "O(n^2)" },
      { label: "D", value: "O(log n)" },
    ],
    correctAnswer: "O(n^2)",
  },
  {
    id: 22,
    text: "Which data structure uses FIFO?",
    options: [
      { label: "A", value: "Stack" },
      { label: "B", value: "Queue" },
      { label: "C", value: "Tree" },
      { label: "D", value: "Heap" },
    ],
    correctAnswer: "Queue",
  },
  {
    id: 23,
    text: "What is the output?",
    code: `print(bool(""))`,
    options: [
      { label: "A", value: "True" },
      { label: "B", value: "False" },
      { label: "C", value: "Error" },
      { label: "D", value: "None" },
    ],
    correctAnswer: "False",
  },
  {
    id: 24,
    text: "What is the output?",
    code: `print([1,2] + [3,4])`,
    options: [
      { label: "A", value: "[4,6]" },
      { label: "B", value: "[1,2,3,4]" },
      { label: "C", value: "Error" },
      { label: "D", value: "[1,2][3,4]" },
    ],
    correctAnswer: "[1,2,3,4]",
  },
  {
    id: 25,
    text: "Reversing a string twice gives?",
    options: [
      { label: "A", value: "Error" },
      { label: "B", value: "Empty" },
      { label: "C", value: "Original" },
      { label: "D", value: "Infinite loop" },
    ],
    correctAnswer: "Original",
  },
  {
    id: 26,
    text: "What is the result of 6 & 3?",
    options: [
      { label: "A", value: "1" },
      { label: "B", value: "2" },
      { label: "C", value: "3" },
      { label: "D", value: "6" },
    ],
    correctAnswer: "2",
  },
  {
    id: 27,
    text: "Recursion uses which data structure internally?",
    options: [
      { label: "A", value: "Queue" },
      { label: "B", value: "Stack" },
      { label: "C", value: "Heap" },
      { label: "D", value: "Tree" },
    ],
    correctAnswer: "Stack",
  },
  {
    id: 28,
    text: "Space complexity of storing n numbers?",
    options: [
      { label: "A", value: "O(1)" },
      { label: "B", value: "O(log n)" },
      { label: "C", value: "O(n)" },
      { label: "D", value: "O(n^2)" },
    ],
    correctAnswer: "O(n)",
  },
  {
    id: 29,
    text: "O(n^2) algorithm with doubled input - runtime increase?",
    options: [
      { label: "A", value: "2x" },
      { label: "B", value: "4x" },
      { label: "C", value: "8x" },
      { label: "D", value: "Same" },
    ],
    correctAnswer: "4x",
  },
  {
    id: 30,
    text: "Which structure orders by priority?",
    options: [
      { label: "A", value: "Stack" },
      { label: "B", value: "Queue" },
      { label: "C", value: "Priority Queue" },
      { label: "D", value: "Array" },
    ],
    correctAnswer: "Priority Queue",
  },
]
