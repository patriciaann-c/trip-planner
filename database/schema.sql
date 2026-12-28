CREATE DATABASE IF NOT EXISTS trip_planner_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE trip_planner_ai;

CREATE TABLE IF NOT EXISTS trips (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  destination VARCHAR(120) NOT NULL,
  days_count INT UNSIGNED NOT NULL,
  budget_max DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  pace ENUM('rilassato', 'bilanciato', 'intenso') NOT NULL DEFAULT 'bilanciato',
  interests JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_trips_created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS itinerary_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trip_id INT UNSIGNED NOT NULL,
  day_number INT UNSIGNED NOT NULL,
  time_slot ENUM('mattina', 'pomeriggio', 'sera') NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  estimated_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  category VARCHAR(50) NOT NULL DEFAULT 'generale',
  rain_alternative VARCHAR(255) NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_items_trip
    FOREIGN KEY (trip_id) REFERENCES trips(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX idx_items_trip_day (trip_id, day_number, sort_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ai_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trip_id INT UNSIGNED NULL,
  model VARCHAR(80) NOT NULL,
  latency_ms INT UNSIGNED NOT NULL DEFAULT 0,
  tokens_used INT UNSIGNED NULL,
  status ENUM('ok', 'fallback', 'error') NOT NULL DEFAULT 'ok',
  error_message VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_logs_trip
    FOREIGN KEY (trip_id) REFERENCES trips(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  INDEX idx_logs_created_at (created_at)
) ENGINE=InnoDB;

CREATE OR REPLACE VIEW v_trips_budget_summary AS
SELECT
  t.id,
  t.title,
  t.destination,
  t.days_count,
  t.budget_max,
  t.pace,
  t.created_at,
  COALESCE(SUM(i.estimated_cost), 0) AS total_estimated,
  t.budget_max - COALESCE(SUM(i.estimated_cost), 0) AS remaining_budget
FROM trips t
LEFT JOIN itinerary_items i ON i.trip_id = t.id
GROUP BY
  t.id, t.title, t.destination, t.days_count,
  t.budget_max, t.pace, t.created_at;