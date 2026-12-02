ALTER TABLE `User` ADD COLUMN `avatarPublicId` VARCHAR(191) NULL;

CREATE TABLE `AvatarCleanup` (
    `publicId` VARCHAR(191) NOT NULL,
    `dueAt` DATETIME(3) NOT NULL,
    INDEX `AvatarCleanup_dueAt_idx` (`dueAt`),
    PRIMARY KEY (`publicId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
