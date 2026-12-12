# Third-party art

The character portraits this game shows are not stored here. Each one is a URL into the wiki that hosts the Yu-Gi-Oh!
Duel Links character art (static.wikia.nocookie.net), fetched by the browser the first time a duelist appears and kept
on the device from then on, the same way a card picture is fetched from the publisher's card CDN. The code holds only
the URL and the square, in `src/game/portraits.ts`; no picture file is shipped or redistributed from this repository.

All rights to that art belong to their owners (Konami). The game's own code is AGPL and lives in `source/`.
