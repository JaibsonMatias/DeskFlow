PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS `users` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `open_id` text NOT NULL UNIQUE,
  `name` text,
  `email` text,
  `login_method` text,
  `role` text NOT NULL DEFAULT 'user' CHECK (`role` IN ('user', 'admin')),
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `last_signed_in` integer
);

CREATE TABLE IF NOT EXISTS `tickets` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `description` text NOT NULL,
  `category` text NOT NULL,
  `status` text NOT NULL DEFAULT 'new'
    CHECK (`status` IN ('new', 'in_progress', 'waiting', 'resolved')),
  `priority` text NOT NULL DEFAULT 'medium'
    CHECK (`priority` IN ('low', 'medium', 'high', 'critical')),
  `due_at` integer NOT NULL,
  `assignee_id` integer,
  `created_by_id` integer NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS `ticket_activities` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `ticket_id` integer NOT NULL,
  `actor_id` integer NOT NULL,
  `kind` text NOT NULL,
  `message` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`ticket_id`) REFERENCES `tickets` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS `tickets_assignee_id_idx` ON `tickets` (`assignee_id`);
CREATE INDEX IF NOT EXISTS `tickets_created_by_id_idx` ON `tickets` (`created_by_id`);
CREATE INDEX IF NOT EXISTS `tickets_due_at_idx` ON `tickets` (`due_at`);
CREATE INDEX IF NOT EXISTS `ticket_activities_ticket_id_idx` ON `ticket_activities` (`ticket_id`);

CREATE INDEX IF NOT EXISTS `tickets_status_due_at_idx` ON `tickets` (`status`, `due_at`);
CREATE INDEX IF NOT EXISTS `tickets_priority_due_at_idx` ON `tickets` (`priority`, `due_at`);
CREATE INDEX IF NOT EXISTS `tickets_assignee_due_at_idx` ON `tickets` (`assignee_id`, `due_at`);
CREATE INDEX IF NOT EXISTS `tickets_updated_at_idx` ON `tickets` (`updated_at`);
CREATE INDEX IF NOT EXISTS `ticket_activities_ticket_created_at_idx` ON `ticket_activities` (`ticket_id`, `created_at`);
