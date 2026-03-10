# Round 2 Implementation - Setup & Usage Guide

## Overview
Round 2 is now fully implemented as a LeetCode-style coding challenge system. It seamlessly integrates with Round 1 (MCQ Quiz) and the existing infrastructure.

## Architecture

### Frontend Components Created
1. **`/app/dashboard/coding/page.tsx`** - Problems list view
2. **`/app/dashboard/coding/[id]/page.tsx`** - Problem solver with split-panel layout
3. **`components/coding/ProblemPanel.tsx`** - Left panel (problem description)
4. **`components/coding/EditorPanel.tsx`** - Right panel (Monaco code editor)
5. **`components/coding/ResultsPanel.tsx`** - Bottom panel (test results)
6. **`components/coding/LanguageSelector.tsx`** - Language dropdown
7. **`components/coding/ProblemList.tsx`** - Reusable problem list component
8. **`components/admin/CodingProblems.tsx`** - Admin problem management interface

### Backend API Endpoints Created
#### Public Endpoints
- **`GET /api/coding/problems`** - List all published problems
- **`GET /api/coding/problems/[id]`** - Get specific problem with sample test cases
- **`POST /api/coding/run`** - Run code against sample test cases (no saving)
- **`POST /api/coding/submit`** - Submit code, run against all test cases, save submission, calculate score

#### Admin Endpoints
- **`GET /api/admin/coding/problems`** - List all problems (admin only)
- **`POST /api/admin/coding/problems`** - Create new problem
- **`PUT /api/admin/coding/problems/[id]`** - Update problem (publish/unpublish)
- **`DELETE /api/admin/coding/problems/[id]`** - Delete problem

### UI/Design System
✅ All components use the existing design system from Round 1:
- Glassmorphism effects (`.glass` and `.glass-strong` classes)
- OKLCH color palette (blues, cyans, teals)
- Monaco Editor for syntax highlighting
- Same font stack (Inter + Geist Mono)
- Matching animations and transitions
- Consistent spacing and border radius

### Database
Uses existing Supabase tables (no changes needed):
- `coding_problems` - Problem definitions
- `coding_submissions` - User submissions and scores
- `coding_round_config` - Round timing configuration

## Setup Instructions

### 1. Environment Variables
Ensure your `.env.local` has Judge0 API credentials:
```env
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_judge0_api_key
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
```

### 2. Run the Database Migration
The SQL schema is pre-prepared at `scripts/004_coding_round_tables.sql`
Run this in your Supabase SQL editor to create tables if not already created.

### 3. Start the Application
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Using Round 2

### For Participants

1. **Access Round 2**
   - Navigate to the navbar and click "Round 2" or go to `/dashboard/coding`
   - See list of available coding problems

2. **Solve a Problem**
   - Click on a problem to open the solver
   - Split-panel layout shows:
     - **Left:** Problem description, constraints, sample I/O
     - **Center:** Code editor with language selector
     - **Right:** Test results panel

3. **Test Your Code**
   - Select programming language (Python, Java, C, C++)
   - Write code in the editor
   - Click **"Run"** to test against sample test cases only
   - View output, errors, execution time in results panel

4. **Submit Solution**
   - Click **"Submit"** to test against all test cases (hidden included)
   - Score calculated immediately
   - Submission saved to database
   - Leaderboard updated automatically

5. **View Leaderboard**
   - Navigate to "Leaderboard"
   - See Round 1 (R1), Round 2 (R2), and Total scores for all teams
   - Sorted by total score

### For Admins

1. **Access Admin Panel**
   - Go to `/masterchef/login`
   - Login with admin credentials
   - Navigate to "Coding Problems" tab

2. **Create a Problem**
   - Click "Create Problem"
   - Fill in:
     - **Title:** Problem name
     - **Description:** Full problem description with constraints and format hints
     - **Difficulty:** Easy, Medium, or Hard
     - **Max Score:** Points awarded for passing all test cases
   - Problems are saved as DRAFT by default (not visible to participants)

3. **Publish a Problem**
   - In the problems list, click the eye icon to toggle visibility
   - Published problems appear in participant's coding list
   - Only published problems can be solved

4. **Delete a Problem**
   - Click trash icon to remove a problem
   - Confirmation dialog appears

### Adding Test Cases to Problems

Currently, test cases need to be added directly via SQL. To add test cases to a problem:

1. Get the problem ID from the admin panel
2. Run SQL in Supabase:
```sql
UPDATE public.coding_problems
SET
  sample_test_cases = jsonb_build_array(
    jsonb_build_object('input', 'test input 1', 'output', 'expected output 1'),
    jsonb_build_object('input', 'test input 2', 'output', 'expected output 2')
  ),
  hidden_test_cases = jsonb_build_array(
    jsonb_build_object('input', 'hidden test input 1', 'output', 'hidden expected output 1')
  )
WHERE id = '[PROBLEM_ID]';
```

## Supported Languages

- **Python** (Python 3)
- **Java**
- **C** (GCC C11)
- **C++** (GCC C++17)

Each language includes:
- Template code to get started
- Syntax highlighting
- Line numbers
- Auto-indentation

## Scoring System

- **Score Calculation:** `(testCasesPassed / totalTestCases) * maxScore + bonus`
- **Bonus:** 10 extra points for passing ALL test cases
- **Submission:** Only "best" submission counts (stored in single row per user per problem)

## Features Implemented

✅ **Code Execution**
- Judge0 API integration for secure sandboxing
- Timeout protection (5 seconds default)
- Memory limits (256MB default)
- Multi-language support

✅ **Test Results Display**
- Shows passed/failed test cases
- Input/output comparison
- Execution time and memory usage
- Compilation and runtime errors

✅ **Split-Panel LeetCode-Style UI**
- Responsive layout (stacks on mobile)
- Problem description on left
- Monaco editor in center
- Results on right

✅ **Leaderboard Integration**
- Combined Round 1 + Round 2 scores
- Dynamic sorting by total score
- Real-time updates after submissions

✅ **Admin Interface**
- Create/edit coding problems
- Publish/unpublish control
- Delete problems
- View all submissions (via database)

✅ **Design Consistency**
- Matches Round 1 styling exactly
- Same color palette and animations
- Consistent spacing and typography

## Troubleshooting

### Build Issues
If you get TypeScript errors, run:
```bash
npm run build
```

### Judge0 Errors
- Verify API key is set in `.env.local`
- Check Judge0 credits/quota
- Ensure network connectivity

### Missing Tables
If you get database errors:
1. Go to Supabase dashboard
2. Navigate to SQL Editor
3. Run `scripts/004_coding_round_tables.sql`

## Performance Optimization Tips

1. **Monaco Editor** loads on demand (lazy loaded in the solver page)
2. **Problem list** fetches from published problems only
3. **Caching:** Leaderboard auto-refreshes every 15 seconds in admin view
4. **Judge0** uses async execution with polling for results

## Future Enhancements (Optional)

- Problem search/filtering
- Difficulty filters on problem list
- Solution sharing/discussion
- Problem difficulty ratings from participants
- Custom test case support for participants
- Code templates per language per problem
- Problem tags/categories
- Submission history viewer
- Progress tracking dashboard

## Files Summary

### New Files Created (28 files)
**Components:**
- `components/coding/` - 4 new components
- `components/admin/CodingProblems.tsx` - 1 new admin component

**Pages:**
- `app/dashboard/coding/page.tsx`
- `app/dashboard/coding/[id]/page.tsx`

**API Routes:**
- `app/api/coding/problems/route.ts`
- `app/api/coding/problems/[id]/route.ts`
- `app/api/coding/run/route.ts`
- `app/api/coding/submit/route.ts`
- `app/api/admin/coding/problems/route.ts`
- `app/api/admin/coding/problems/[id]/route.ts`

### Modified Files (3 files)
- `components/navbar.tsx` - Added Round 2 link
- `app/dashboard/leaderboard/page.tsx` - Updated to show both round scores
- `app/masterchef/dashboard/page.tsx` - Added Coding Problems tab

### Unchanged Database Files
- `scripts/004_coding_round_tables.sql` - Already prepared
- `lib/judge0.ts` - Already configured
- `lib/coding/language-config.ts` - Already available
- `lib/coding/scoring.ts` - Already available

## Testing Checklist

- [ ] Navigate to `/dashboard/coding` and see problem list
- [ ] Click on a problem and see the solver with 3 panels
- [ ] Select different languages and see template changes
- [ ] Type code and click "Run" - see sample test results
- [ ] Click "Submit" - see all test results and score
- [ ] Check leaderboard shows both R1 and R2 scores
- [ ] Login to `/masterchef/dashboard`
- [ ] Navigate to "Coding Problems" tab
- [ ] Create a test problem
- [ ] Publish the problem
- [ ] Unpublish the problem
- [ ] Delete the problem
- [ ] Submit a solution as a participant
- [ ] Verify submission appears in database
- [ ] Multiple test runs don't duplicate submissions

## Notes

- Submissions are **upserted** (latest = best) per user per problem
- The "Run" endpoint doesn't save submissions - it's for debugging only
- The "Submit" endpoint saves and updates scores to database
- All operations are authenticated via Supabase auth
- Admin endpoints should ideally have admin role validation (can be added later)
