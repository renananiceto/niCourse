-- Reset existing courses so standalone students only see courses explicitly assigned to them (or explicitly enabled in Acesso Geral)
UPDATE "Course" SET "allowGeneralAccess" = false;
