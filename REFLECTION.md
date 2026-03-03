# Reflection on AI-Assisted Development

## What I Learned

Using AI agents on a domain-heavy project like FuelEU Maritime taught me that **the quality of output is entirely determined by the quality of context you provide**. When I included the regulation article number, the exact formula, and unit labels in my prompts, the agent produced production-ready code. When I was vague ("implement compliance balance"), it hallucinated plausible but wrong constants.

The hexagonal architecture pattern proved to be a particularly good fit for AI-assisted development. Because the core, ports, and adapters are strictly separated, I could prompt the agent for each layer independently — domain entities, then port interfaces, then use cases, then adapters — without risk of the agent mixing concerns.

## Efficiency Gains vs Manual Coding

| Task | Manual Estimate | With AI | Saving |
|------|----------------|---------|--------|
| Prisma schema + repositories | 3h | 40min | ~75% |
| Unit test scaffolding | 2h | 30min | ~75% |
| Express controller boilerplate | 2h | 25min | ~80% |
| Core business logic (CB, pooling) | 2h | 1.5h | ~25% |
| Architecture design | 1h | 1h | 0% |

The biggest gains were in **boilerplate** and **test scaffolding** — areas where structure is repetitive and the agent rarely makes domain mistakes. The smallest gain was in core logic, where regulation-specific knowledge required careful human oversight.

## What I'd Do Differently Next Time

1. **Provide the regulation PDF text directly** in the prompt rather than paraphrasing it — the agent would have fewer chances to hallucinate constants
2. **Define a `tasks.md` upfront** (Cursor-style) listing every file to be generated before starting, so the agent has global context across all prompts
3. **Write the test cases first** and use them as spec for the agent — test-driven prompting produces more accurate implementations
4. **Pin the Prisma version** in the prompt — the agent defaulted to older API syntax that required correction
5. **Use structured output** for complex domain objects — prompting the agent to return JSON schemas before code produced cleaner TypeScript interfaces
