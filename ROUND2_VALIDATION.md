# Round 2 Gating & Leaderboard Validation

This document describes how to validate the Round 2 access gating and leaderboard scoring end-to-end.

---

## 1) Verify Round 2 Config is Available

1. Open the admin dashboard at `/masterchef/dashboard`.
2. Navigate to the **Competition** tab.
3. In the **Round 2 Control** section, confirm:
   - Round 2 can be opened/closed using the button.
   - The **Qualifying Teams** number can be changed and saved.

> Note: If `qualifying_teams` is set to `0`, Round 2 becomes open to all teams.

---

## 2) Verify Qualifier Logic (Backend)

### 2.1 Expected Behavior

- Round 2 is only accessible when:
  1) Round 2 is started (`is_started = true`), and
  2) Round 2 is NOT finished (`is_finished = false`), and
  3) The team is among the top‑N teams ordered by `score DESC`, `penalties ASC` (where N is `qualifying_teams`).

### 2.2 Manual Test (Using the UI)

1. Ensure you are logged in as an **admin** (`/masterchef/login`).
2. Set `Qualifying Teams` to a small number (e.g., `3`) and open Round 2.
3. Use the team sign-up flow to create at least 4 teams.
4. Submit solutions in Round 1 to produce different scores: make sure at least 4 teams have different scores.
5. Log in as the **4th place** team and try to access the coding interface and run/submit code.
   - The API should return **403 Forbidden** with reason `You did not qualify for Round 2`.
6. Log in as one of the top 3 teams and confirm the team can run and submit code normally.

> Tip: Use your browser network tab to inspect `/api/coding/run` and `/api/coding/submit` responses.

---

## 3) Verify Leaderboard Integration

### 3.1 What Should Happen

- The leaderboard should display:
  - `R1` (Round 1 score)
  - `R2` (Round 2 score calculated as the best submission score per problem)
  - `Total` = `R1 + R2`

- The leaderboard uses the `leaderboard_combined` view in the database.

### 3.2 Manual Test

1. Submit multiple Round 2 solutions with varying correctness.
2. Confirm the admin leaderboard (`/masterchef/dashboard`, **Leaderboard** tab) updates to show accurate R2 and Total.
3. Confirm the public leaderboard (`/dashboard/leaderboard`) shows the same values.

---

## 4) Optional Quick Script Validation

If you have a Supabase service role key, run the helper script to validate the qualifying logic (SQL view vs. team ordering):

```bash
SUPABASE_URL=<your url> \
  SUPABASE_SERVICE_ROLE_KEY=<your service role key> \
  node scripts/validate_round2.js
```

This script will:

- Read `coding_round_config`
- Fetch the top‑N teams using the same ordering used by `ensureTeamCanAccessRound2`
- Fetch the top‑N rows from `leaderboard_combined`
- Compare them and report any mismatches

---

## 5) Notes / Known Behavior

- Round 2 access is denied if `round2_config.is_finished` is `true`.
- The leaderboard view uses only **successful** submissions for Round 2 scoring (best score per problem).
