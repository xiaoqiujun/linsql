-- linsql 示例数据库
-- 覆盖场景：单表查询、多表关联、条件组合（between/like/OR）、分组聚合、排序分页
-- 初始化：mysql -u root -p < examples/sql/schema.sql

CREATE DATABASE IF NOT EXISTS `linsql_demo`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `linsql_demo`;

DROP TABLE IF EXISTS `sc_score`;
DROP TABLE IF EXISTS `sc_course`;
DROP TABLE IF EXISTS `sc_student`;
DROP TABLE IF EXISTS `sc_teacher`;
DROP TABLE IF EXISTS `sc_class`;

CREATE TABLE `sc_class` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `grade` VARCHAR(20) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='班级';

CREATE TABLE `sc_teacher` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `class_id` INT UNSIGNED DEFAULT NULL,
  `role` VARCHAR(20) NOT NULL DEFAULT 'teacher',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1 启用，0 停用',
  `deleted_at` DATETIME DEFAULT NULL,
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_class_id` (`class_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='教师';

CREATE TABLE `sc_student` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `teacher_id` INT UNSIGNED DEFAULT NULL,
  `class_id` INT UNSIGNED DEFAULT NULL,
  `gender` ENUM('male', 'female') NOT NULL DEFAULT 'male',
  `score` DECIMAL(5, 2) NOT NULL DEFAULT 0,
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_teacher_id` (`teacher_id`),
  KEY `idx_class_id` (`class_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='学生';

CREATE TABLE `sc_course` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `credit` DECIMAL(3, 1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='课程';

CREATE TABLE `sc_score` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `student_id` INT UNSIGNED NOT NULL,
  `course_id` INT UNSIGNED NOT NULL,
  `score` DECIMAL(5, 2) NOT NULL DEFAULT 0,
  `exam_time` DATE NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_student_course` (`student_id`, `course_id`),
  KEY `idx_course_id` (`course_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='成绩';

INSERT INTO `sc_class` (`id`, `name`, `grade`) VALUES
  (1, '一班', '高一'),
  (2, '二班', '高一'),
  (3, '三班', '高二');

INSERT INTO `sc_teacher` (`id`, `username`, `class_id`, `role`, `status`, `deleted_at`) VALUES
  (1, '张三', 1, 'teacher', 1, NULL),
  (2, '李四', 2, 'teacher', 1, NULL),
  (3, '王五', 3, 'admin', 1, NULL),
  (4, '赵六', 1, 'teacher', 0, NULL),
  (5, '张小明', 2, 'teacher', 1, NULL);

INSERT INTO `sc_student` (`id`, `username`, `teacher_id`, `class_id`, `gender`, `score`) VALUES
  (1, '陈一', 1, 1, 'male', 88.50),
  (2, '林二', 1, 1, 'female', 92.00),
  (3, '王三', 2, 2, 'male', 75.50),
  (4, '赵四', 2, 2, 'female', 59.00),
  (5, '孙五', 3, 3, 'male', 66.00),
  (6, '周六', 3, 3, 'female', 81.50),
  (7, '吴七', 1, 1, 'male', 45.00),
  (8, '郑八', 5, 2, 'female', 98.00);

INSERT INTO `sc_course` (`id`, `name`, `credit`) VALUES
  (1, '数学', 4.0),
  (2, '语文', 3.0),
  (3, '英语', 3.0);

INSERT INTO `sc_score` (`student_id`, `course_id`, `score`, `exam_time`) VALUES
  (1, 1, 91.00, '2026-06-20'),
  (1, 2, 85.00, '2026-06-21'),
  (1, 3, 88.00, '2026-06-22'),
  (2, 1, 95.00, '2026-06-20'),
  (2, 2, 90.00, '2026-06-21'),
  (2, 3, 93.00, '2026-06-22'),
  (3, 1, 72.00, '2026-06-20'),
  (3, 2, 78.00, '2026-06-21'),
  (3, 3, 70.00, '2026-06-22'),
  (4, 1, 58.00, '2026-06-20'),
  (4, 2, 62.00, '2026-06-21'),
  (4, 3, 55.00, '2026-06-22'),
  (5, 1, 66.00, '2026-06-20'),
  (5, 2, 70.00, '2026-06-21'),
  (5, 3, 60.00, '2026-06-22'),
  (6, 1, 84.00, '2026-06-20'),
  (6, 2, 80.00, '2026-06-21'),
  (6, 3, 79.00, '2026-06-22'),
  (7, 1, 46.00, '2026-06-20'),
  (7, 2, 50.00, '2026-06-21'),
  (7, 3, 42.00, '2026-06-22'),
  (8, 1, 99.00, '2026-06-20'),
  (8, 2, 97.00, '2026-06-21'),
  (8, 3, 98.00, '2026-06-22');
