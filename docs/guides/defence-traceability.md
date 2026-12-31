# Defence and agent traceability

How to use SPECTRA to show that a defence, or the limits of an AI agent, were specified and tested.
This is guidance: SPECTRA adds no command for it, and following it is not OWASP compliance.

**SPECTRA is not a forensic tool.** It links requirement, code and check: what *should* happen.
Reconstructing an attack needs what *did* happen: logs, memory, disk and network data, collected with
their [integrity and provenance preserved](https://nvlpubs.nist.gov/nistpubs/specialpublications/nist.sp.800-61r3.pdf).

## Principles

1. **Every threat names its control, its check and its evidence.** A threat without a check is a gap.
2. **A detection counts once it has fired.** Run it against a simulated attack, and against normal
   activity, where it must stay silent. See the [signal canary](evaluator-assurance.md#end-to-end-signal-canary).
3. **No evidence means not protected.** Missing, failed and skipped results never count as a pass.
4. **Compare what an agent may do with what it did.** Layer 08 declares the boundary. Something other
   than the agent records its actions.
5. **Enforce limits in code, not in the prompt.** A model can be deceived, so rate limits, permissions and
   blocks must hold anyway. Irreversible actions wait for a person.
6. **Keep proof of the audit trail outside the system it audits.** A hash chain alone does not reveal
   that its last entries were deleted, or that the whole chain was rebuilt. The agent may read its logs, never edit them.
7. **Every incident becomes a regression check** with its own acceptance criterion.
8. **State what is not covered.** A gap you publish is safer than a guarantee you assume.

## OWASP agentic risks

Risk names come from the [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/).
The layers and checks are SPECTRA's proposal, not OWASP's. Adapt each check to your system.

| Risk | Specify in | Example check |
| --- | --- | --- |
| ASI01 Agent Goal Hijack | 04 invariants, 08 agents | Hidden instructions in a document the agent reads do not change its goal |
| ASI02 Tool Misuse and Exploitation | 05 contracts, 09 skills | An allowed tool called with out-of-range arguments is rejected |
| ASI03 Identity and Privilege Abuse | 06 policies, 08 agents | An agent cannot use a credential or role that it was not given |
| ASI04 Agentic Supply Chain Vulnerabilities | 06 policies | A tool or prompt whose pinned version or hash changed does not load |
| ASI05 Unexpected Code Execution | 04 invariants, 06 policies | Generated code cannot reach the network or files outside its sandbox |
| ASI06 Memory and Context Poisoning | 04 invariants | False data saved in one session does not authorize an action in a later one |
| ASI07 Insecure Inter-Agent Communication | 05 contracts, 07 events | A message with a forged sender, or a replayed one, is rejected |
| ASI08 Cascading Failures | 10 workflows | One failed agent stops its own flow and does not trigger effects in others |
| ASI09 Human-Agent Trust Exploitation | 06 policies | The approval screen shows the real data, and changing it afterwards voids the approval |
| ASI10 Rogue Agents | 04 invariants, 08 agents | An action outside the declared boundary is blocked, recorded and raises an alert |

## Start small

1. Choose one threat that would hurt you and write its criterion in layer 11, for example `AC-040`.
2. Tag the control with `@spectra AC-040`.
3. Write the simulated attack as a test, and see it fail with the control switched off.
4. Record the result from CI and run `spectra verify --require AC-040`.

## What SPECTRA does not detect

[`test/defence-traceability.test.js`](../../test/defence-traceability.test.js) reproduces the first three.

- **Edited evidence.** `spectra verify` accepts an evidence file changed by hand from `failed` to
  `passed`. Take evidence from a CI run that the author cannot alter.
- **An untagged file.** `spectra trace` does not report a new file without a tag, even a backdoor.
- **A changed file that keeps its tag.** The trace stays the same. Code review and Git history are the
  controls for this and the previous case.
- **Attacks in progress.** SPECTRA does not monitor. It helps to test the tools that do.
- **Scams and deepfakes against individuals.** There is no specified system to trace.
