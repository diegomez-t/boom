# Avatars

The human avatars are faces of the **Notionists** style, generated with
[DiceBear](https://www.dicebear.com) from 12 fixed seeds (listed in
`apps/web/scripts/generate-avatars.mjs`).

> Notionists by [Zoish](https://heyzoish.gumroad.com/l/notionists), released
> under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
> (public domain dedication; attribution is not required but is given).

Each SVG keeps this attribution in its `<metadata>`, and the profile dialog and
the about page credit it (`profile.avatarCredit`, `about.credits`,
`AVATAR_CREDIT` in `apps/web/lib/avatars.ts`). Keep them when changing the
images.

Files are `face-01.svg` to `face-12.svg`, matching the ids in
`packages/protocol/src/avatars.ts`. The `bot` id has no image: it renders as
the name's initial with a badge.

The strokes are black. In the dark theme `Avatar.module.css` inverts the image
so they stay visible.

To regenerate (the output is deterministic):

    pnpm --filter @boom/web exec node scripts/generate-avatars.mjs

`@dicebear/*` are dev dependencies used only by that script, never by the app.
