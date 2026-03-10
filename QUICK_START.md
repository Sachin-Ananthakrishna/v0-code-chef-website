# Round 2 - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. Start the Dev Server
```bash
npm run dev
```
Server runs on `http://localhost:3000`

### 2. Create a Test Problem (via SQL)
Run this in your Supabase SQL editor:

```sql
INSERT INTO public.coding_problems (
  id, title, description, difficulty, max_score,
  sample_test_cases, hidden_test_cases, is_published
) VALUES (
  gen_random_uuid(),
  'Hello, World!',
  'Write a program that prints "Hello, World!" to the output.

Constraints:
- No input required
- Must output exactly "Hello, World!"',
  'easy',
  100,
  jsonb_build_array(
    jsonb_build_object('input', '', 'output', 'Hello, World!')
  ),
  jsonb_build_array(
    jsonb_build_object('input', '', 'output', 'Hello, World!')
  ),
  true
);
```

### 3. Test the Application

#### As a Student:
1. Go to `http://localhost:3000/dashboard/coding`
2. See the "Hello, World!" problem
3. Click it to open the solver
4. Type Python code:
   ```python
   print("Hello, World!")
   ```
5. Click "Run" → See sample test pass
6. Click "Submit" → See submission saved + score displayed

#### As an Admin:
1. Go to `http://localhost:3000/masterchef/dashboard`
2. Login with admin credentials
3. Click "Coding Problems" tab
4. Create a new problem:
   - Title: "Sum Two Numbers"
   - Description: "Add two numbers"
   - Difficulty: Easy
   - Max Score: 100
5. Click "Create"
6. Toggle eye icon to publish
7. Delete with trash icon to remove

### 4. Check Leaderboard
1. Go to `http://localhost:3000/dashboard/leaderboard`
2. See columns: Rank | Team | R1 | R2 | Total
3. Submit solutions to update R2 score

---

## 🛠️ Environment Setup Checklist

- [ ] `npm install` run successfully
- [ ] `.env.local` has Judge0 credentials
- [ ] Supabase URL and keys in environment
- [ ] Database migration applied (`004_coding_round_tables.sql`)
- [ ] Development server running (`npm run dev`)
- [ ] Can access `/dashboard/coding` without errors
- [ ] Can access `/masterchef/dashboard` without errors

---

## 💡 Key Testing Scenarios

### Test 1: Code Execution (Python)
```python
# Input: none
print("test output")  # Expected: "test output"
```

### Test 2: Language Switching
- Select Python → see Python template
- Select Java → see Java template
- Code clears on switch

### Test 3: Error Handling
- Submit code with syntax error → See "Compilation Error"
- Submit code that times out → See "Timeout" error
- Submit code with wrong output → See test case comparison

### Test 4: Leaderboard Update
- Submit solution → Score appears in leaderboard immediately

### Test 5: Admin Creates Problem
- Create problem → appears in admin list
- Publish problem → appears for students
- Unpublish → disappears for students
- Delete → removed from list

---

## 📞 Troubleshooting Quick Fixes

| Issue | Fix |
|-------|-----|
| Port 3000 in use | `lsof -i :3000 && kill -9` or use different port |
| Build errors | `npm run build` to see full errors |
| Judge0 errors | Check API key in .env.local |
| Database errors | Verify migration ran via `SELECT * FROM coding_problems;` |
| Navbar not updating | Clear browser cache or hard refresh (Ctrl+Shift+R) |
| Editor not loading | Check if Monaco Editor CSS loaded (check network tab) |

---

## 🎯 Success Criteria

You know Round 2 is working when:
✅ You can see problem list at `/dashboard/coding`
✅ You can open a problem solver with 3 panels visible
✅ You can write code and click "Run"
✅ Test results appear in the right panel
✅ You can click "Submit" and see a score
✅ Leaderboard shows R1 and R2 scores
✅ Admin can create and publish problems
✅ Submitted solutions don't duplicate in database

---

## 📚 Full Documentation

For comprehensive documentation, see:
- **`ROUND2_SETUP.md`** - Complete setup guide
- **`ROUND2_IMPLEMENTATION_SUMMARY.md`** - Architecture & features

---

## 🎉 You're All Set!

Round 2 is ready to use. Start testing and enjoying the LeetCode-style coding challenges!
