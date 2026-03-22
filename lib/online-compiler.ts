import { ProgrammingLanguage } from "@/lib/coding/language-config"

const ONLINE_COMPILER_API_KEY = process.env.ONLINE_COMPILER_API_KEY || ""
const ONLINE_COMPILER_API_URL =
  process.env.ONLINE_COMPILER_API_URL ||
  "https://api.onlinecompiler.io/api/run-code-sync/"

export interface CompilerExecutionResult {
  success: boolean
  output: string
  status: string
  executionTime: number
  compileError?: string
  runtimeError?: string
  error?: string
}

export interface CompilerTestCase {
  input: string
  output: string
}

export interface BatchExecutionResult {
  testResults: Array<{
    testCaseIndex: number
    input: string
    expectedOutput: string
    actualOutput: string
    passed: boolean
    executionTime: number
    error?: string
  }>
  allPassed: boolean
  totalExecutionTime: number
}

const ONLINE_COMPILER_LANGUAGE_MAP: Record<ProgrammingLanguage, string> = {
  python: "python-3.14",
  c: "gcc-15",
  cpp: "g++-15",
  java: "openjdk-25",
}

function parseCompilerResponse(payload: unknown, executionTime: number): CompilerExecutionResult {
  const parsedPayload =
    payload && typeof payload === "object"
      ? (payload as {
          output?: unknown
          error?: unknown
          status?: unknown
          exit_code?: unknown
        })
      : {}

  const output = typeof parsedPayload.output === "string" ? parsedPayload.output : ""
  const responseError = typeof parsedPayload.error === "string" ? parsedPayload.error : ""
  const status = typeof parsedPayload.status === "string" ? parsedPayload.status : "error"
  const isSuccess = status === "success" && responseError.trim().length === 0

  return {
    success: isSuccess,
    output,
    status,
    executionTime,
    compileError: !isSuccess && responseError ? responseError : undefined,
    runtimeError: !isSuccess && responseError ? responseError : undefined,
    error: !isSuccess ? responseError || "Code execution failed" : undefined,
  }
}

export async function runCodeWithOnlineCompiler(
  sourceCode: string,
  language: ProgrammingLanguage,
  stdin = "",
  _timeLimit = 5
): Promise<CompilerExecutionResult> {
  if (!ONLINE_COMPILER_API_KEY) {
    return {
      success: false,
      output: "",
      status: "configuration_error",
      executionTime: 0,
      error: "ONLINE_COMPILER_API_KEY is not configured.",
    }
  }

  const mappedLanguage = ONLINE_COMPILER_LANGUAGE_MAP[language]
  const requestPayload: { compiler: string; code: string; input?: string } = {
    compiler: mappedLanguage,
    code: sourceCode,
  }

  if (stdin.length > 0) {
    requestPayload.input = stdin
  }

  console.log("[OnlineCompiler] Request payload:", requestPayload)

  try {
    const start = Date.now()
    const response = await fetch(ONLINE_COMPILER_API_URL, {
      method: "POST",
      headers: {
        Authorization: ONLINE_COMPILER_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
    })

    const payload = await response.json().catch(() => ({}))
    const elapsed = Date.now() - start

    console.log("[OnlineCompiler] API response:", {
      httpStatus: response.status,
      payload,
    })

    const parsed = parseCompilerResponse(payload, elapsed)

    if (!response.ok) {
      return {
        ...parsed,
        success: false,
        status: parsed.status || "error",
        error: parsed.error || `Online compiler request failed with status ${response.status}.`,
      }
    }

    return parsed
  } catch (error) {
    return {
      success: false,
      output: "",
      status: "request_failed",
      executionTime: 0,
      error:
        error instanceof Error
          ? error.message
          : "Failed to execute code using online compiler.",
    }
  }
}

export async function executeCodeAgainstTestCases(
  sourceCode: string,
  language: ProgrammingLanguage,
  testCases: CompilerTestCase[],
  timeLimit = 5
): Promise<BatchExecutionResult> {
  const testResults: BatchExecutionResult["testResults"] = []
  let totalExecutionTime = 0

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i]
    const result = await runCodeWithOnlineCompiler(
      sourceCode,
      language,
      testCase.input,
      timeLimit
    )

    const expectedOutput = testCase.output.trim()
    const actualOutput = result.output.trim()
    const passed = result.success && expectedOutput === actualOutput

    totalExecutionTime += result.executionTime

    testResults.push({
      testCaseIndex: i,
      input: testCase.input,
      expectedOutput,
      actualOutput,
      passed,
      executionTime: result.executionTime,
      error: result.error || result.compileError || result.runtimeError,
    })
  }

  return {
    testResults,
    allPassed: testResults.every((testResult) => testResult.passed),
    totalExecutionTime,
  }
}
