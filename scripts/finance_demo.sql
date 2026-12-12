\set ON_ERROR_STOP on
\getenv reader_password REPORT_READER_PASSWORD
SELECT 'CREATE DATABASE finance_demo'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'finance_demo') \gexec
\connect finance_demo
BEGIN;
SELECT format('CREATE ROLE report_reader LOGIN PASSWORD %L', :'reader_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'report_reader') \gexec
CREATE TABLE IF NOT EXISTS public.finance_data (
    period text NOT NULL,
    category text NOT NULL,
    plan numeric NOT NULL,
    fact numeric NOT NULL,
    kind text NOT NULL,
    PRIMARY KEY (period, category)
);
CREATE TEMP TABLE demo_rows (
    period text, category text, plan numeric, fact numeric, kind text
) ON COMMIT DROP;
INSERT INTO demo_rows VALUES
    ('2026-09', 'Выручка', 1940000, 1980000, 'income'),
    ('2026-10', 'Выручка', 2026000, 1996000, 'income'),
    ('2026-10', 'Заработная плата', 740000, 750000, 'expense'),
    ('2026-10', 'Аренда', 170000, 170000, 'expense');

LOCK TABLE public.finance_data IN SHARE ROW EXCLUSIVE MODE;

UPDATE public.finance_data AS target
SET plan = source.plan, fact = source.fact, kind = source.kind
FROM demo_rows AS source
WHERE target.period::text = source.period
  AND target.category = source.category;

INSERT INTO public.finance_data (period, category, plan, fact, kind)
SELECT source.period, source.category, source.plan, source.fact, source.kind
FROM demo_rows AS source
WHERE NOT EXISTS (
    SELECT 1
    FROM public.finance_data AS target
    WHERE target.period::text = source.period
      AND target.category = source.category
);
GRANT CONNECT ON DATABASE finance_demo TO report_reader;
GRANT USAGE ON SCHEMA public TO report_reader;
GRANT SELECT ON public.finance_data TO report_reader;
COMMIT;
