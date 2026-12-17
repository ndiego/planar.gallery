# Planar Gallery

[**planar.gallery**](https://planar.gallery) · [Painting skills](#painting-skills) · [Development guide](docs/development.md) · [Odyssey catalog](scripts/odyssey.json)

Planar Gallery brings together a WordPress gallery and a set of Codex skills for creating AI-generated paintings of imagined worlds. The first collection takes details from *Magic: The Gathering* card illustrations and imagines the landscapes beyond their frames.

[![Storm over Otaria — a white-cloaked rider beside a lone tree as lightning strikes the distant grasslands](docs/previews/storm-over-otaria.webp)](docs/previews/storm-over-otaria.webp)

*Storm over Otaria* · Odyssey 01B · Inspired by Eric Peterson’s *Plains*

## Odyssey · Dominaria

Follow the same paladin and bay horse through five basic lands. At low tide they canter across wet sand. In the fens the horse lowers its head to push through the reeds. By the time they reach Krosa, the paladin is walking beside the horse.

<p align="center">
  <a href="docs/previews/low-tide-at-balshan-bay.webp"><img src="docs/previews/low-tide-at-balshan-bay.webp" width="24%" alt="Low Tide at Balshan Bay — a blue-cloaked rider on the shore opposite a stone arch"></a>
  <a href="docs/previews/the-fens-of-otaria.webp"><img src="docs/previews/the-fens-of-otaria.webp" width="24%" alt="The Fens of Otaria — a hooded rider wading among cypresses"></a>
  <a href="docs/previews/dusk-in-the-pardics.webp"><img src="docs/previews/dusk-in-the-pardics.webp" width="24%" alt="Dusk in the Pardics — a rider descending a mountain trail above a lake"></a>
  <a href="docs/previews/the-road-to-krosa.webp"><img src="docs/previews/the-road-to-krosa.webp" width="24%" alt="The Road to Krosa — the paladin leading his horse through a sunlit clearing"></a>
</p>

Each print has two renditions. **A** shows the landscape alone. **B** adds the traveler. The gallery pairs each study with the card that inspired it and credits the original illustrator. Both renditions are free to download and print when the gallery opens.

| Print | Study | Inspiration | Original illustrator |
|:---|:---|:---|:---|
| 01 | [Storm over Otaria](docs/previews/storm-over-otaria.webp) | Plains · 333 | Eric Peterson |
| 02 | [Low Tide at Balshan Bay](docs/previews/low-tide-at-balshan-bay.webp) | Island · 338 | Rob Alexander |
| 03 | [The Fens of Otaria](docs/previews/the-fens-of-otaria.webp) | Swamp · 339 | Jerry Tiritilli |
| 04 | [Dusk in the Pardics](docs/previews/dusk-in-the-pardics.webp) | Mountain · 346 | Tony Szczudlo |
| 05 | [The Road to Krosa](docs/previews/the-road-to-krosa.webp) | Forest · 349 | Jerry Tiritilli |

## Painting skills

The plane tells us where a scene takes place. **You choose how it is painted.** Set a direction for one painting, carry it through a collection, or share it across several worlds. Odyssey is one example. Its treatment, traveler, and paired renditions are optional for new work.

Open this repository in Codex and call a skill by name. Start with `$planar-painting` for a new scene or use an individual skill for a specific task.

| Skill | When to use it |
| --- | --- |
| [planar-research](.agents/skills/planar-research/SKILL.md) | Establish what belongs in a particular place and era. |
| [planar-inspiration](.agents/skills/planar-inspiration/SKILL.md) | Find the detail in a source illustration that can carry a new composition. |
| [planar-art-direction](.agents/skills/planar-art-direction/SKILL.md) | Describe the desired treatment and what to take from each reference. |
| [planar-continuity](.agents/skills/planar-continuity/SKILL.md) | Keep characters, gear, creatures, and landmarks recognizable across scenes. |
| [planar-painting](.agents/skills/planar-painting/SKILL.md) | Plan the composition, stage figures, and generate a painting. |
| [planar-renditions](.agents/skills/planar-renditions/SKILL.md) | Make a focused repair or a variation while preserving the rest of the scene. |
| [planar-review](.agents/skills/planar-review/SKILL.md) | Inspect anatomy, repetition, lighting, continuity, and changes between versions. |
| [planar-publish](.agents/skills/planar-publish/SKILL.md) | Prepare approved artwork, credits, and metadata for WordPress. |

### A traveler in two scenes

> Use `$planar-painting` to plan a ferry crossing on Dominaria in ink and wash. Give the three elves on the near bank distinct jobs as the ferry docks. Let the passengers on the far bank read as small groups of silhouettes.

Once the ferryman's design is approved, use `$planar-continuity` to record his features, clothing, and gear in a [subject record](art/subject-template.md). Link the approved image and the record from each [painting brief](art/painting-template.md).

> Use `$planar-painting` for a second scene with the same ferryman and treatment. Show him from behind, walking home with his lantern. Check the position of his belt pouch against the approved reference.

For a correction, give `$planar-renditions` the image and describe what should change. Use `$planar-review` to compare the result with the original. See [art records](art/README.md) for how to preserve decisions between sessions and keep private working files out of Git.

## How the gallery works

A [WordPress block theme](theme/planar-gallery) frames the artwork. The [Planar Collection plugin](plugin/planar-collection) renders the gallery and keeps track of prints, collections, planes, and renditions. On smaller screens, each landscape opens at a chosen focal point and visitors can pan across it.

The [development guide](docs/development.md) covers local setup, building the theme and plugin, and managing the catalog through the WordPress REST API. This repository includes web previews. The 5K originals and card scans live in the gallery’s media library.

Built and maintained by [Nick Diego](https://nickdiego.com/).

---

Planar Gallery is unofficial Fan Content permitted under the [Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy). It is not approved or endorsed by Wizards of the Coast. Portions of the materials used are property of Wizards of the Coast. © Wizards of the Coast LLC.
