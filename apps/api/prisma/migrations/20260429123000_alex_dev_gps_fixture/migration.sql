UPDATE "User"
SET "canUseDevGpsSimulator" = false;

UPDATE "User"
SET "canUseDevGpsSimulator" = true
WHERE "email" = 'alex.runner@example.com';
