import { createRailwayContext, project, type service } from "railway/iac";
import { expect, it } from "vitest";
import program from "../../.railway/railway";
import packageJson from "../../package.json";

const load = async (environment: string) => {
  const definition = await program(
    createRailwayContext({ environment }),
    project,
  );
  const services = definition.resources
    ?.flat()
    .filter((r) => r?.type === "service") as ReturnType<typeof service>[];
  return { services };
};

it.each(["staging", "production"])("describes %s in Europe", async (name) => {
  const { services } = await load(name);
  expect(services.map((s) => s.name)).toEqual(["database", "web"]);
  for (const item of services) {
    expect(JSON.stringify(item)).toContain("europe-west4");
  }
  expect(JSON.stringify(services[1])).toContain(`"value":"${name}"`);
});

it("only asks for the staging password on staging", async () => {
  const web = async (name: string) =>
    JSON.stringify((await load(name)).services[1]);
  expect(await web("staging")).toContain("STAGING_PASSWORD");
  expect(await web("production")).not.toContain("STAGING_PASSWORD");
});

it("refuses any other environment", async () => {
  await expect(async () => load("local")).rejects.toThrow("staging or");
});

it("names the environment in every command, and can never delete", () => {
  const commands = Object.entries(packageJson.scripts).filter(([, script]) =>
    script.includes("railway "),
  );
  expect(commands).toHaveLength(4);
  for (const [name, script] of commands) {
    const environment = name.split(":")[1];
    for (const command of script.split(" && ")) {
      if (command.startsWith("railway ")) {
        expect(command).toContain(`--environment ${environment}`);
      }
    }
    expect(script).not.toContain("destructive");
  }
});
