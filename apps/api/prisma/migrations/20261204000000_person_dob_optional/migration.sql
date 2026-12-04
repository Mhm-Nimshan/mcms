-- AlterTable: date of birth is no longer mandatory
ALTER TABLE `persons` MODIFY `dob` DATE NULL;
