-- Remove hardcoded 'MA' default from country_code so the value always comes from user input
ALTER TABLE addresses ALTER COLUMN country_code DROP DEFAULT;
ALTER TABLE addresses ALTER COLUMN country_code SET NOT NULL;
