ALTER TABLE Membership MODIFY athleteId VARCHAR(191) NULL,
  ADD localName VARCHAR(191) NULL, ADD localBirthDate DATE NULL,
  MODIFY status ENUM('PENDING','APPROVED','REJECTED','REMOVED') NOT NULL DEFAULT 'PENDING';
ALTER TABLE TrainingRecord ADD membershipId VARCHAR(191) NULL;

-- Removed athletes can still have historical records. Recover one archived profile per team.
INSERT INTO Membership (id, teamId, athleteId, status, createdAt, updatedAt)
SELECT UUID(), old.teamId, old.athleteId, 'REMOVED', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)
FROM (SELECT DISTINCT t.teamId, r.athleteId FROM TrainingRecord r JOIN Training t ON t.id=r.trainingId) old
JOIN User u ON u.id=old.athleteId
LEFT JOIN Membership m ON m.teamId=old.teamId AND m.athleteId=old.athleteId
WHERE m.id IS NULL;
-- Preserve history even when the original account no longer exists.
INSERT INTO Membership (id, teamId, localName, status, createdAt, updatedAt)
SELECT CONCAT('arch-', SHA2(CONCAT(t.teamId, ':',r.athleteId),256)), t.teamId, 'Atleta removido', 'REMOVED', MIN(t.createdAt), CURRENT_TIMESTAMP(3)
FROM TrainingRecord r JOIN Training t ON t.id=r.trainingId LEFT JOIN User u ON u.id=r.athleteId
WHERE u.id IS NULL GROUP BY t.teamId,r.athleteId;
UPDATE TrainingRecord r JOIN Training t ON t.id=r.trainingId
JOIN Membership m ON m.teamId=t.teamId AND (m.athleteId=r.athleteId OR m.id=CONCAT('arch-',SHA2(CONCAT(t.teamId, ':',r.athleteId),256)))
SET r.membershipId=m.id;
ALTER TABLE TrainingRecord MODIFY membershipId VARCHAR(191) NOT NULL DEFAULT '',
  ADD UNIQUE INDEX TrainingRecord_trainingId_membershipId_key(trainingId,membershipId),
  ADD CONSTRAINT TrainingRecord_membershipId_fkey FOREIGN KEY (membershipId) REFERENCES Membership(id) ON DELETE CASCADE ON UPDATE CASCADE;
-- Existing seed scripts and older writers supply only the account identifier.
CREATE TRIGGER training_record_profile BEFORE INSERT ON TrainingRecord FOR EACH ROW
SET NEW.membershipId = (
  SELECT m.id FROM Membership m JOIN Training t ON t.teamId=m.teamId
  WHERE t.id=NEW.trainingId AND IF(NULLIF(NEW.membershipId,'') IS NULL, m.athleteId=NEW.athleteId, m.id=NEW.membershipId)
);
