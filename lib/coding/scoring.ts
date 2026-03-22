/**
 * Scoring Utility
 * Calculates scores for coding submissions
 */

const BONUS_POINTS = 10; // Bonus for perfect score

/**
 * Calculate score based on test cases passed
 */
export function calculateScore(
  testCasesPassed: number,
  totalTestCases: number,
  maxScore: number
): number {
  if (totalTestCases === 0) {
    return 0;
  }

  const baseScore = Math.round((testCasesPassed / totalTestCases) * maxScore);

  // Award bonus points for perfect score
  if (testCasesPassed === totalTestCases) {
    return baseScore + BONUS_POINTS;
  }

  return Math.max(0, baseScore);
}

type ProblemDifficulty = "easy" | "medium" | "hard"

interface DifficultyWeights {
  publicCasePoints: number
  hiddenCasePoints: number
  perfectBonus: number
}

const DIFFICULTY_WEIGHTS: Record<ProblemDifficulty, DifficultyWeights> = {
  easy: {
    publicCasePoints: 3,
    hiddenCasePoints: 4,
    perfectBonus: 4,
  },
  medium: {
    publicCasePoints: 5,
    hiddenCasePoints: 10,
    perfectBonus: 5,
  },
  hard: {
    publicCasePoints: 10,
    hiddenCasePoints: 20,
    perfectBonus: 10,
  },
}

export interface Round2ScoreBreakdown {
  publicPassed: number
  publicTotal: number
  hiddenPassed: number
  hiddenTotal: number
  totalPassed: number
  totalTests: number
  publicScore: number
  hiddenScore: number
  bonus: number
  totalScore: number
}

function normalizeDifficulty(difficulty: string): ProblemDifficulty {
  const lowered = difficulty.toLowerCase()
  if (lowered === "easy" || lowered === "medium" || lowered === "hard") {
    return lowered
  }

  return "easy"
}

export function calculateRound2DifficultyScore(
  difficulty: string,
  publicPassed: number,
  publicTotal: number,
  hiddenPassed: number,
  hiddenTotal: number
): Round2ScoreBreakdown {
  const normalizedDifficulty = normalizeDifficulty(difficulty)
  const weights = DIFFICULTY_WEIGHTS[normalizedDifficulty]

  const safePublicPassed = Math.max(0, Math.min(publicPassed, publicTotal))
  const safeHiddenPassed = Math.max(0, Math.min(hiddenPassed, hiddenTotal))
  const safePublicTotal = Math.max(0, publicTotal)
  const safeHiddenTotal = Math.max(0, hiddenTotal)

  const publicScore = safePublicPassed * weights.publicCasePoints
  const hiddenScore = safeHiddenPassed * weights.hiddenCasePoints
  const totalPassed = safePublicPassed + safeHiddenPassed
  const totalTests = safePublicTotal + safeHiddenTotal
  const bonus = totalTests > 0 && totalPassed === totalTests ? weights.perfectBonus : 0

  return {
    publicPassed: safePublicPassed,
    publicTotal: safePublicTotal,
    hiddenPassed: safeHiddenPassed,
    hiddenTotal: safeHiddenTotal,
    totalPassed,
    totalTests,
    publicScore,
    hiddenScore,
    bonus,
    totalScore: publicScore + hiddenScore + bonus,
  }
}

/**
 * Get score percentage
 */
export function getScorePercentage(testCasesPassed: number, totalTestCases: number): number {
  if (totalTestCases === 0) {
    return 0;
  }

  return (testCasesPassed / totalTestCases) * 100;
}

/**
 * Determine difficulty color
 */
export function getDifficultyColor(difficulty: string): string {
  switch (difficulty.toLowerCase()) {
    case 'easy':
      return 'text-green-500';
    case 'medium':
      return 'text-yellow-500';
    case 'hard':
      return 'text-red-500';
    default:
      return 'text-gray-500';
  }
}

/**
 * Determine difficulty badge styling
 */
export function getDifficultyBadgeClass(difficulty: string): string {
  switch (difficulty.toLowerCase()) {
    case 'easy':
      return 'bg-green-500/15 text-green-400';
    case 'medium':
      return 'bg-yellow-500/15 text-yellow-400';
    case 'hard':
      return 'bg-red-500/15 text-red-400';
    default:
      return 'bg-gray-500/15 text-gray-400';
  }
}

/**
 * Format execution time for display
 */
export function formatExecutionTime(timeMs: number): string {
  if (timeMs < 1000) {
    return `${Math.round(timeMs)}ms`;
  }
  return `${(timeMs / 1000).toFixed(2)}s`;
}

/**
 * Format memory for display
 */
export function formatMemory(memoryMb: number): string {
  if (memoryMb < 1024) {
    return `${Math.round(memoryMb)}MB`;
  }
  return `${(memoryMb / 1024).toFixed(2)}GB`;
}

/**
 * Determine status badge color
 */
export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'success':
      return 'bg-green-500/15 text-green-400';
    case 'pending':
    case 'running':
      return 'bg-blue-500/15 text-blue-400';
    case 'compilation_error':
    case 'runtime_error':
    case 'wrong_answer':
      return 'bg-red-500/15 text-red-400';
    case 'timeout':
      return 'bg-orange-500/15 text-orange-400';
    default:
      return 'bg-gray-500/15 text-gray-400';
  }
}

/**
 * Get user-friendly status message
 */
export function getStatusMessage(status: string): string {
  switch (status.toLowerCase()) {
    case 'success':
      return 'Accepted';
    case 'pending':
      return 'Pending';
    case 'running':
      return 'Running...';
    case 'compilation_error':
      return 'Compilation Error';
    case 'runtime_error':
      return 'Runtime Error';
    case 'timeout':
      return 'Time Limit Exceeded';
    case 'wrong_answer':
      return 'Wrong Answer';
    default:
      return status;
  }
}
