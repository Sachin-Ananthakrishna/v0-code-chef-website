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
