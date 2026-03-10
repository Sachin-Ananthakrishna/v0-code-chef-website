/**
 * Judge0 API Client
 * Handles code execution via Judge0 API
 * Supports Python, Java, C, C++
 */

const JUDGE0_API_BASE_URL = process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_API_KEY = process.env.JUDGE0_API_KEY || '';
const JUDGE0_API_HOST = process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com';

// Language ID mappings for Judge0
export const LANGUAGE_IDS = {
  python: 71,
  java: 62,
  c: 50,
  cpp: 54,
};

export interface TestCase {
  input: string;
  output: string;
}

export interface ExecutionResult {
  success: boolean;
  output: string;
  error?: string;
  status: string;
  executionTime: number;
  memoryUsed?: number;
  compileError?: string;
  runtimeError?: string;
}

export interface SubmissionToken {
  token: string;
}

/**
 * Submit code to Judge0 for execution
 */
export async function submitCodeToJudge0(
  sourceCode: string,
  language: keyof typeof LANGUAGE_IDS,
  stdin: string = '',
  timeLimit: number = 5
): Promise<SubmissionToken | null> {
  const languageId = LANGUAGE_IDS[language];

  if (!languageId) {
    throw new Error(`Unsupported language: ${language}`);
  }

  if (!JUDGE0_API_KEY) {
    console.error('JUDGE0_API_KEY is not set');
    return null;
  }

  try {
    const response = await fetch(`${JUDGE0_API_BASE_URL}/submissions?base64_encoded=false&wait=false`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-RapidAPI-Key': JUDGE0_API_KEY,
        'X-RapidAPI-Host': JUDGE0_API_HOST,
      },
      body: JSON.stringify({
        language_id: languageId,
        source_code: sourceCode,
        stdin: stdin,
        cpu_time_limit: timeLimit,
        memory_limit: 256000, // 256 MB in KB
      }),
    });

    if (!response.ok) {
      console.error(`Judge0 submission failed: ${response.statusText}`);
      return null;
    }

    const data = (await response.json()) as SubmissionToken;
    return data;
  } catch (error) {
    console.error('Judge0 submission error:', error);
    return null;
  }
}

/**
 * Poll Judge0 for submission results
 */
export async function fetchJudge0Result(token: string): Promise<ExecutionResult | null> {
  if (!JUDGE0_API_KEY) {
    console.error('JUDGE0_API_KEY is not set');
    return null;
  }

  try {
    const response = await fetch(`${JUDGE0_API_BASE_URL}/submissions/${token}?base64_encoded=false`, {
      method: 'GET',
      headers: {
        'X-RapidAPI-Key': JUDGE0_API_KEY,
        'X-RapidAPI-Host': JUDGE0_API_HOST,
      },
    });

    if (!response.ok) {
      console.error(`Judge0 result fetch failed: ${response.statusText}`);
      return null;
    }

    const data = await response.json() as any;

    // Handle the response
    const statusId = data.status?.id;
    const status = data.status?.description || 'Unknown';

    let result: ExecutionResult = {
      success: statusId === 3, // 3 = Accepted
      output: data.stdout || '',
      status: status,
      executionTime: data.time ? parseFloat(data.time) * 1000 : 0, // Convert to ms
      memoryUsed: data.memory ? Math.ceil(data.memory / 1024) : 0, // Convert to MB
    };

    // Handle errors
    if (data.compile_output && data.compile_output.trim().length > 0) {
      result.compileError = data.compile_output;
      result.success = false;
    }

    if (data.runtime_error && data.runtime_error.trim().length > 0) {
      result.runtimeError = data.runtime_error;
      result.success = false;
    }

    if (statusId === 4 || statusId === 5) { // 4 = Wrong Answer, 5 = Time Limit
      result.success = false;
      result.error = statusId === 5 ? 'Time Limit Exceeded' : 'Wrong Answer';
    }

    return result;
  } catch (error) {
    console.error('Judge0 result fetch error:', error);
    return null;
  }
}

/**
 * Poll Judge0 until result is ready (with timeout)
 */
export async function waitForJudge0Result(
  token: string,
  maxAttempts: number = 20,
  delayMs: number = 500
): Promise<ExecutionResult | null> {
  let attempts = 0;

  while (attempts < maxAttempts) {
    const result = await fetchJudge0Result(token);

    if (!result) {
      return null;
    }

    // Check if processing is complete (status_id 1 = In Queue, 2 = Processing)
    if (result.status !== 'In Queue' && result.status !== 'Processing') {
      return result;
    }

    attempts++;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return {
    success: false,
    output: '',
    status: 'Timeout',
    executionTime: 0,
    error: 'Execution timeout - submission took too long',
  };
}

/**
 * Execute code against multiple test cases
 */
export async function executeCodeAgainstTestCases(
  sourceCode: string,
  language: keyof typeof LANGUAGE_IDS,
  testCases: TestCase[],
  timeLimit: number = 5
): Promise<{
  testResults: Array<{
    testCaseIndex: number;
    input: string;
    expectedOutput: string;
    actualOutput: string;
    passed: boolean;
    executionTime: number;
    error?: string;
  }>;
  allPassed: boolean;
  totalExecutionTime: number;
}> {
  const testResults = [];
  let totalExecutionTime = 0;

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];

    // Submit code
    const token = await submitCodeToJudge0(sourceCode, language, testCase.input, timeLimit);

    if (!token) {
      testResults.push({
        testCaseIndex: i,
        input: testCase.input,
        expectedOutput: testCase.output,
        actualOutput: '',
        passed: false,
        executionTime: 0,
        error: 'Failed to submit to Judge0',
      });
      continue;
    }

    // Wait for result
    const result = await waitForJudge0Result(token.token);

    if (!result) {
      testResults.push({
        testCaseIndex: i,
        input: testCase.input,
        expectedOutput: testCase.output,
        actualOutput: '',
        passed: false,
        executionTime: 0,
        error: 'Failed to retrieve result from Judge0',
      });
      continue;
    }

    // Check if output matches
    const expectedOutput = testCase.output.trim();
    const actualOutput = result.output.trim();
    const passed = expectedOutput === actualOutput && result.success;

    totalExecutionTime += result.executionTime;

    testResults.push({
      testCaseIndex: i,
      input: testCase.input,
      expectedOutput,
      actualOutput,
      passed,
      executionTime: result.executionTime,
      error: result.compileError || result.runtimeError || result.error,
    });
  }

  const allPassed = testResults.every((r) => r.passed);

  return {
    testResults,
    allPassed,
    totalExecutionTime,
  };
}

/**
 * Map language string to Judge0 language ID
 */
export function mapLanguageToId(language: string): number | null {
  const id = LANGUAGE_IDS[language as keyof typeof LANGUAGE_IDS];
  return id || null;
}

/**
 * Get supported languages
 */
export function getSupportedLanguages(): string[] {
  return Object.keys(LANGUAGE_IDS);
}
