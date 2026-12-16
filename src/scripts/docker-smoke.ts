/**
 * CI build gate: the image builds, starts as a non-root user and passes its own
 * healthcheck.   bun run docker:smoke   (needs Docker; no API needed)
 */
const SERVICE = "web";
const NAME = "tezretail-web-smoke";
const COMPOSE = ["docker", "compose", "-f", "docker-compose.yml"];
const TIMEOUT_MS = 90_000;
const POLL_MS = 2000;

const sh = (cmd: string[]) => Bun.spawnSync(cmd, { stdout: "pipe", stderr: "pipe" });
const must = (cmd: string[]) => {
  const res = Bun.spawnSync(cmd, { stdout: "inherit", stderr: "inherit" });
  if (res.exitCode !== 0) throw new Error(`${cmd.join(" ")} failed`);
};

try {
  must([...COMPOSE, "build", SERVICE]);
  must([...COMPOSE, "up", "-d", "--wait"]);
  const started = Date.now();
  let status = "";
  while (Date.now() - started < TIMEOUT_MS) {
    status = sh(["docker", "inspect", "-f", "{{.State.Health.Status}}", NAME]).stdout.toString().trim();
    if (status === "healthy") break;
    await Bun.sleep(POLL_MS);
  }
  const user = sh(["docker", "exec", NAME, "id", "-u"]).stdout.toString().trim();
  if (status !== "healthy") throw new Error(`container is ${status || "not running"} after ${TIMEOUT_MS / 1000}s`);
  if (user === "0") throw new Error("container runs as root");
  console.log(`docker:smoke PASS — healthy, uid ${user}`);
} finally {
  sh([...COMPOSE, "down", "-v"]);
}
