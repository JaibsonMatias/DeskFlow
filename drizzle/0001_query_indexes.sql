CREATE INDEX IF NOT EXISTS `tickets_status_due_at_idx` ON `tickets` (`status`, `due_at`);
CREATE INDEX IF NOT EXISTS `tickets_priority_due_at_idx` ON `tickets` (`priority`, `due_at`);
CREATE INDEX IF NOT EXISTS `tickets_assignee_due_at_idx` ON `tickets` (`assignee_id`, `due_at`);
CREATE INDEX IF NOT EXISTS `tickets_updated_at_idx` ON `tickets` (`updated_at`);
CREATE INDEX IF NOT EXISTS `ticket_activities_ticket_created_at_idx` ON `ticket_activities` (`ticket_id`, `created_at`);
