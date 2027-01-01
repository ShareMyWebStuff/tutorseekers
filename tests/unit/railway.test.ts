import { readFileSync } from "node:fs";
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
  expect(services.map((s) => s.name)).toEqual(["database", "soketi", "web"]);
  for (const item of services) {
    expect(JSON.stringify(item)).toContain("europe-west4");
  }
  expect(JSON.stringify(services[2])).toContain(`"value":"${name}"`);
});

it("only asks for the staging password on staging", async () => {
  const web = async (name: string) =>
    JSON.stringify((await load(name)).services[2]);
  expect(await web("staging")).toContain("STAGING_PASSWORD");
  expect(await web("production")).not.toContain("STAGING_PASSWORD");
});

it("connects the site to Soketi, and keeps its secret out of the file", async () => {
  const [, soketi, web] = (await load("staging")).services.map((item) =>
    JSON.stringify(item),
  );
  // Railway only makes up a value when it is written this way.
  expect(soketi).toContain('"generator":"${{secret(48)}}"');
  expect(soketi).toContain('"value":"0.0.0.0"');
  expect(web).toContain("http://${{soketi.RAILWAY_PRIVATE_DOMAIN}}:6001");
  expect(web).toContain("https://${{soketi.RAILWAY_PUBLIC_DOMAIN}}");
});

it("runs the same Soketi everywhere", async () => {
  const version = /quay\.io\/soketi\/soketi:[\w.-]+/;
  const files = [
    ".railway/railway.ts",
    "compose.yaml",
    ".github/workflows/verify.yml",
  ].map((file) => version.exec(readFileSync(file, "utf8"))?.[0]);
  expect(files[0]).toBeTruthy();
  expect(new Set(files).size).toBe(1);
});

it("gives Soketi an address before the site is built", () => {
  for (const name of ["ship:staging", "ship:production"] as const) {
    const steps = packageJson.scripts[name].split(" && ");
    const step = (start: string) =>
      steps.findIndex((command) => command.startsWith(start));
    expect(step("railway domain --service soketi")).toBeGreaterThan(
      step("railway config apply"),
    );
    expect(step("railway up")).toBeGreaterThan(step("railway domain"));
  }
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
