import { app } from "./app";
import { DEMO_MODE } from "./config/firebase";
import { seedDemo } from "./seeds/demo.seed";

const port = Number(process.env.PORT) || 8080;

const start = async () => {
  if (DEMO_MODE) await seedDemo();
  // En demo solo se escucha en este equipo, no en la red local.
  app.listen(port, DEMO_MODE ? "127.0.0.1" : "0.0.0.0", () => {
  console.log(`API listening on port ${port}`);
});
};

start();
