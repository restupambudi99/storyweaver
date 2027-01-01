# Story Weaver and Script Studio restyle

Direction retained: True-black flat, seed 230749657, from the existing login. No redraw, framework change, added dependency, provider change or database migration. Product face: the woven Story Weaver mark, neutral dark surfaces, Arial, cyan focus, inverted primary actions. Real product vocabulary replaces decorative terminal dots, numbered heading chips and generator pictograms.

Screen questions: Storyboard asks which narration and character references should become scenes; Script Studio asks which brief should become the next script. The settings/menu order below 9Router is retained. Six generators, the light theme, editable results, copy/download, autosave and VO handoff retain their original handlers.

Before inspection: home had an oversized 48px title (one warning); Script Studio had three failing findings (emoji, tiny labels, mobile text clipped at the edge) and five warnings. Production screenshots were captured before editing. The new home title is 28px desktop / 24px mobile; new Script Studio title is 26px / 24px. Mobile generator navigation is a labeled native selector instead of a clipped horizontal strip.

Visual review at 1440, 768 and 390px: shared mark, equal gutters, quieter navigation, neutral surface steps, visible field outlines, readable text and one clear primary action per task. Empty output panels shrink to their content; populated panels retain an editor-sized workspace. No found imagery, external font, sample business statistics or stock illustrations. Shadow on the status toast is intentional: it is a floating overlay, not a resting card.

The remaining card-height warning compares a persistent output editor to a shorter form section; these are independent work panes, not peer cards, so their heights intentionally differ rather than adding empty space to each section.

Functional verification: 24 existing tests pass; TypeScript and production build pass. A real authenticated browser created a prompt, autosaved it, reloaded and recovered it, generated an actual script through 9Router, then handed the exact result to the home VO textarea. Add/remove character, VO/idea toggle, settings expansion and theme toggle passed without browser runtime exceptions. Original account draft content was restored after the write test. All six generators were also switched using the new mobile selector without page overflow or runtime exceptions.
