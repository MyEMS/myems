-- ---------------------------------------------------------------------------------------------------------------------
-- 警告：升级前备份数据库
-- WARNING: BACKUP YOUR DATABASE BEFORE UPGRADING
-- 此脚本仅用于将6.11.0升级到6.12.0
-- THIS SCRIPT IS ONLY FOR UPGRADING 6.11.0 TO 6.12.0
-- 当前版本号在`myems_system_db`.`tbl_versions`中查看
-- THE CURRENT VERSION CAN BE FOUND AT `myems_system_db`.`tbl_versions`
-- ---------------------------------------------------------------------------------------------------------------------

START TRANSACTION;

DROP TABLE IF EXISTS `myems_user_db`.`tbl_verification_codes`;

UPDATE `myems_system_db`.`tbl_versions` SET version='6.12.0', release_date='2026-12-29' WHERE id=1;

COMMIT;
