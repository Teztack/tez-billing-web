// Conventional Commits, enforced by `standards-check commit-msg` (lefthook + CI on PR titles).
// This file exists so editor plugins that read commitlint config show the same rules.
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [2, "always", ["feat", "fix", "perf", "refactor", "test", "docs", "build", "ci", "chore", "revert", "style"]],
    "header-max-length": [2, "always", 72],
    "subject-case": [2, "never", ["sentence-case", "start-case", "pascal-case", "upper-case"]],
    "subject-full-stop": [2, "never", "."],
    "body-max-line-length": [2, "always", 100],
  },
};

export default config;
