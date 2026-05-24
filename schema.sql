-- Database Schema for DevPulse (Day 1)

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100)  NOT NULL,
  email       VARCHAR(150)  UNIQUE NOT NULL,
  password    TEXT          NOT NULL,
  role        VARCHAR(20)   NOT NULL DEFAULT 'contributor'
                            CHECK (role IN ('contributor', 'maintainer')),
  created_at  TIMESTAMPTZ   DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   DEFAULT NOW()
);
