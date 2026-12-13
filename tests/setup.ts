import "dotenv/config";

// Les tests d'intégration doivent toujours cibler la base de test dédiée.
// En environnement local, elle pointe vers la branche Neon de développement.
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
