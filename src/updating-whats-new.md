# Updating What's New

The [What's New](#/Home/updates.md/) page shows the latest highlights of Lime Elements to the people who use the library. It is a short, curated list, and it is not written automatically. When you add something that consumers will want to know about, add a card for it in the same pull request.

The cards live in one file: `src/examples/whats-new/whats-new-items.ts`. The list is sorted with the newest card first.

## When does a change need a card?

Add a card when a developer who uses Lime Elements can do something new after upgrading. Think of the changelog entries of type `feat`, but only the ones worth a headline.

A card is **needed** for:

- a new public component, also when it is marked `@beta`
- a new prop, event, slot or method of a public component that changes what the consumer can build
- a new type of a component, such as a new chart type

A card is **not** needed for:

- `@private` components. They are not part of what we promise to consumers. Their effect on a public component can still be a card for that public component.
- bug fixes, visual polish, and accessibility fixes. Users may notice them as improvements, but consumers do not need to change anything or learn anything new.
- changes that only affect the docs, tests, or build
- small additions, such as one more CSS custom property, that are better explained in the docs of the component

When in doubt, ask this question: "Would a developer open the docs of this component because of this card?" If not, leave it out.

## What a card contains

Each card is an object in the `whatsNewItems` array:

| Field           | What to write                                                                                                                                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `componentName` | The name of the public component, written as in the docs menu, for example `'Tab Bar'`. The "Go to" button links to `#/component/limel-tab-bar/`, so the name must match a real page.                                                                 |
| `heading`       | Two to five words, starting with a verb or describing the new thing, for example `'Let users reorder tabs'`. For a new component, use `'Brand new component'`.                                                                                        |
| `description`   | One short paragraph, two or three sentences at most. Say what the consumer can now do, and name the prop, event or type in backticks. Mention a breaking change plainly.                                                                              |
| `releaseDate`   | The date of the release that contains the feature, as `YYYY-MM-DD`.                                                                                                                                                                                   |
| `version`       | The version of that release, without a leading `v`, for example `'40.39.0'`. The card links to the release on GitHub.                                                                                                                                 |
| `breaking`      | `true` when the release contains a breaking change, which is a commit marked with `!` or a `BREAKING CHANGE:` footer. The card then shows a "Breaking change" badge. The description says plainly what consumers must change. Leave it out otherwise. |
| `type`          | Only `'component'`, and only for a brand new component. Leave it out for features.                                                                                                                                                                    |
| `demoTag`       | The tag of the example shown inside the card. See below.                                                                                                                                                                                              |

Write for the consumer, in plain words. Say what they get, not how it was built.

## Which version and date to write

The card is added in the same pull request as the feature, so the release does not exist yet. Work it out like this:

1. Find the latest released version. It is the top entry of `CHANGELOG.md` on `main`, or the newest tag.
2. Find the highest bump among the commits that will be in the release: `feat` gives a minor bump (`40.38.0` becomes `40.39.0`), `fix` and `perf` give a patch bump, and a breaking change (`!` or a `BREAKING CHANGE:` footer) gives a major bump (`41.0.0`). Check the commits of the pull request, and any commits already on `main` that have not been released yet.
3. Use the day the pull request is expected to be merged as `releaseDate`.

Each merge to `main` is released on its own, so another pull request that merges first changes the number. Check the version again after every push, and again right before merging. If the version moved, update the card.

## The demo

The card is narrow, about 15rem wide, and the cards are packed together in a masonry grid. A demo has to be small, ideally the size of one or two controls.

1. Look at the examples of the component. If one of them is already small and shows the new feature on its own, use it: set `demoTag` to its tag, for example `'limel-example-slider-unset'`.
2. If every example is too big, because it has controls, an event printer, a long form or a large chart, write a page-only demo in `src/examples/whats-new/examples/`. Name the tag `limel-whats-new-example-<feature>`, and keep it as small as it can be: no controls, no event printer, no text around it. Reuse `whats-new-examples.scss`.

Page-only demos exist only for this page. Do not add them to the docs of the component, and do not add them to the component's `@exampleComponent` list.

Open the page in the browser and look at the card in light and dark mode before you push. A card that is much taller than the others gets a smaller demo.

## Removing old cards

The page says that it shows the highlights of the past 6 months. When you add a card, remove every card whose `releaseDate` is more than 6 months old, together with the page-only demo it was using. A demo that no card uses anymore is deleted too. Keep the examples of the components themselves.

## Commit and pull request

Changes to the cards and to their demos are documentation, so they are `docs` commits with the scope `whats-new`, for example `docs(whats-new): add a card for vertical tabs`. See [Commits & Pull Requests](#/Home/commits-and-prs.md/).

Add the card in the pull request of the feature, as its own commit, so that the card is reviewed together with what it describes. If the feature was released without a card, add it in a separate pull request and take the version and date from `CHANGELOG.md`.

## Asking CodeRabbit to draft the card

CodeRabbit can remind you of the card, and draft it. In a pull request that adds a `feat` for consumers, a comment like the one below is enough:

```text
@coderabbitai Does this PR need a card on the What's New page? Follow
src/updating-whats-new.md. If it does, suggest the change to
src/examples/whats-new/whats-new-items.ts as a code suggestion, with the
version and date worked out from CHANGELOG.md and the commits of this PR. If a
small example already exists, name it. If none does, suggest a small
page-only demo for src/examples/whats-new/examples/. Also list the cards that
are older than 6 months and should be removed.
```

CodeRabbit can only suggest changes, and it cannot look at the page. Read the suggestion, check the version, and open the page to see the card before you apply it like any other review suggestion.
