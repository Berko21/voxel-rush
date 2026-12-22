CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`host` text NOT NULL,
	`guest` text,
	`state` text NOT NULL,
	`input` text,
	`updated` integer NOT NULL,
	`joined` integer
);
--> statement-breakpoint
CREATE INDEX `room_expiry` ON `rooms` (`updated`);