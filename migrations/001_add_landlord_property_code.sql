-- Add landlord_code to users and property_code to properties
ALTER TABLE `users`
  ADD COLUMN `landlord_code` VARCHAR(20) NULL UNIQUE AFTER `role`;

ALTER TABLE `properties`
  ADD COLUMN `property_code` VARCHAR(20) NULL UNIQUE AFTER `property_type`;

-- Note: Run this migration against your `property maintenance` database before using
-- the updated endpoints that reference these columns.