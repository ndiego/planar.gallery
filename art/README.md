# Art records

Use these records to carry decisions between sessions. Start small. A single painting can use just the [painting brief](painting-template.md). Copy templates as needed, remove unused sections, and link related records by relative path.

| Path under this directory | What belongs here |
| --- | --- |
| `paintings/<slug>.md` | Brief, direction, reference roles, revision history, and approval status |
| `subjects/<id>.md` | [Subject record](subject-template.md) for a recurring figure, creature, object, or place |
| `directions/<slug>.md` | Shared user-approved treatment and its scope, linked from each applicable painting |

For shared direction, reuse the direction section of the brief. List the works or collections it applies to. Keep the setting independent. Record a one-off override on the individual painting.

Before rendering, open the linked records and inspect the referenced images. After review, note which version was accepted and any deliberate changes to a recurring subject. Keep earlier states intact so a scene can be revisited out of order.

This repository is public. Keep private drafts, prompts, scans, and large originals in the ignored `local/art/` directory or external storage. Use stable asset names or media IDs in shared records. Local files must be supplied separately on another machine. Only commit material intended for public sharing.
