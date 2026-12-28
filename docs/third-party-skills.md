# Third-party skills

These project-local OpenCode skills were copied from the following upstream
repositories. Upstream commits are recorded so updates can be reviewed
deliberately rather than pulled in implicitly.

| Skill(s) | Upstream | Commit | License |
| --- | --- | --- | --- |
| `vercel-react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | MIT (as declared in skill metadata) |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | `336a501bafa5d34c3d91f39b45d35636d410252b` | MIT |
| `frontend-design` | [Ilm-Alan/frontend-design](https://github.com/Ilm-Alan/frontend-design) | `f8966e6cc9b90247aa102d71f7e675ec3462b419` | MIT |
| `graphify` | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | `1ecd1cd3829bd02332ef0f11e3ea66ded9602560` | Apache-2.0; upstream also retains prior MIT portions |
| `ponytail` and its six companion skills | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | `c01848810e995f356b91dfcf5d1d24fa8c5dda67` | MIT |

The skills are under `.opencode/skills/` and are project-scoped. The Graphify
prompt was adapted to avoid automatic package installation. Its upstream
`references/` directory and CLI are not included; workflows requiring either
must stop and report that prerequisite. No upstream installer or script was
executed during installation.
