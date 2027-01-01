# Decipher

A mobile word puzzle game with twenty puzzles, a custom keyboard and light and dark themes. Passwordless profiles, results and progress are shared via SQLite in the players volume. Only deploy on a trusted private network. Anyone with access can play as any profile. Keep the volume when updating.

Run `docker compose up -d` and open `http://localhost:18473`. Update with `docker compose pull && docker compose up -d`.

To build from source, run `docker compose -f compose.local.yml up -d --build` and open `http://localhost:8080`.

Before publishing a new build, update VERSION and BUILD in game.js to the same YYYY.MM.DD.N value. The daily sequence starts at 1. Settings displays the installed build.
