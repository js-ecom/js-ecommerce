import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import { defineConfig as ormConfig, postgres17 } from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  parent: false,
  orm: ormConfig({
    family: postgres17,
    target: postgres17,
    contract: {
      path: "./prisma/schema.prisma",
      requiredCapabilities: [...postgres17],
    },
    migrations: {
      dir: "./prisma/migrations",
    },
  }),
});