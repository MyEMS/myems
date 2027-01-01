-- ---------------------------------------------------------------------------------------------------------------------
-- 警告：升级前备份数据库
-- WARNING: BACKUP YOUR DATABASE BEFORE UPGRADING
-- 此脚本仅用于将6.12.0升级到7.1.0
-- THIS SCRIPT IS ONLY FOR UPGRADING 6.12.0 TO 7.1.0
-- 当前版本号在`myems_system_db`.`tbl_versions`中查看
-- THE CURRENT VERSION CAN BE FOUND AT `myems_system_db`.`tbl_versions`
-- ---------------------------------------------------------------------------------------------------------------------

START TRANSACTION;

DROP TABLE IF EXISTS `myems_user_db`.`tbl_new_users`;

UPDATE `myems_system_db`.`tbl_versions` SET version='7.1.0RC', release_date='2027-1-29' WHERE id=1;

COMMIT;
