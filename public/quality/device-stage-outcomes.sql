-- SQLite. Import test-attempts.csv into test_attempts with its header names.
-- Cast attempt explicitly so CSV imports with TEXT affinity sort numerically.
-- The report treats each device/stage/production date as one check.
WITH ranked_attempts AS (
  SELECT
    date, device, line, stage, result, reason,
    ROW_NUMBER() OVER (
      PARTITION BY date, device, stage ORDER BY CAST(attempt AS INTEGER)
    ) AS first_row,
    ROW_NUMBER() OVER (
      PARTITION BY date, device, stage ORDER BY CAST(attempt AS INTEGER) DESC
    ) AS latest_row
  FROM test_attempts
),
check_results AS (
  SELECT date, device, line, stage,
    MAX(CASE WHEN first_row = 1 THEN result END) AS first_result,
    MAX(CASE WHEN latest_row = 1 THEN result END) AS latest_result,
    MAX(CASE WHEN latest_row = 1 THEN reason END) AS latest_reason,
    COUNT(*) AS attempts
  FROM ranked_attempts
  GROUP BY date, device, line, stage
)
SELECT date, device, line, stage,
  CASE
    WHEN latest_result = 'FAIL' THEN 'Unresolved'
    WHEN first_result = 'PASS' THEN 'First pass'
    ELSE 'Recovered'
  END AS outcome,
  attempts,
  CASE WHEN latest_result = 'FAIL' THEN latest_reason ELSE '' END AS reason
FROM check_results
ORDER BY date, device, stage;
