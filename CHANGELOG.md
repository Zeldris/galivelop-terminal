# Changelog

One entry per version; what each one brings is in [`docs/roadmap.md`](docs/roadmap.md) (in Spanish).

## 1.7.0 — Installer

- T91: on narrow panels the network graph, the Ecosystem summary (now on as many lines as it needs) and far-off scheduled times are no longer cut; "Today" keeps the previous session's spend after `/clear`, `/resume` or `/branch` and gets its line as soon as it appears; system processes no longer list the Mod's own watch reader, recognise the installed `grun` and drop arguments glued to a process name; every mod test now has a common 30 s timeout.

## 1.6.0 — History, alerts and measurements

- T88: the image service is asked as `gvig` (falling back to `gimg`), its row is named after the command that answered, and `python -m gvig` shows as a service in the Processes view.
- T69: the mod writes a summary per session outside the repo (`$XDG_STATE_HOME/gvterm/resumenes/<id>.json`: machine peaks and
  lows, context, compactions and spend per day; format in [`docs/resumen-de-sesion.md`](docs/resumen-de-sesion.md), kept 365
  days). The USAGE column of the Session view adds today's spend against the average of the last 7 days with spend, in amber
  above 1.5 times the average.
- T68: the mod shows a toast when RAM, the home or `/tmp` disk, the battery, or the CPU or GPU temperature reaches the danger
  (magenta) state in two readings in a row, once per crossing. Temperature colours move to amber from 85 °C and magenta from 95 °C.
- T67: the mod saves a sample of the machine and the top processes (short name only, never the command line) every 30 s to a
  per-session file outside the repo (`$XDG_STATE_HOME/gvterm/muestras/<id>.jsonl`, 2 MiB per file, 50 MiB for the folder). The Machine view draws small bar
  graphs (`▁▂▃▄▅▆▇█`) of RAM, CPU temperature and network, plus CPU and context at full screen, from the samples in memory.
- T87: sweep of minor notes: a read of the mod launched through a wrapper no longer shows as a process; the Ecosystem summary of
  the Overview also counts the Inbox and `gimg`; the Watch retries every 10 minutes after 5 failures instead of stopping; a far
  scheduled task drops the weekday when a narrow table does not fit; the Watch read offset comes from the bytes of the file; and
  a reused pid only counts as the running watch if its command line is `gvc` or `gdev`.
- T89: the Installer window carries the app icon and, on Linux, the id of its menu entry (`galivelop-terminal`); the
  AppImage lives in `~/Desktop/galivelop-apps/`.

## 1.5.1 — Ecosystem notes cleanup

- T86: sweep of the minor notes of the Watch (T65) and scheduled tasks (T66): the Watch only counts a process as running when
  its `/proc/<pid>/cmdline` says `gvc` or `gdev`, a line crossing the partial-read cut arrives whole, a non-UTF-8 byte no longer
  throws the read offset off, and the read stops after 5 failures; `<1 min` replaces «less than 1 min»; a scheduled task more
  than 6 days away shows its day of the month; the next-run search no longer returns a past minute when the clocks go back;
  and the mini at 80 columns keeps « · in 4m» whenever dropping it would not fit another piece.

## 1.5.0 — Ecosystem

- T62: the Panel (Ecosystem and Overview views) lists the pending Requests and Notices of the session's repo, read with
  `gvsd inbox --json --no-refresh` (read only, never `--ack`); fields from outside are cleaned of control characters and cut.
  Without `gvsd`, or with output that is not understood, nothing shows and nothing fails; an empty Inbox is one short line.
- T63: the Panel (Ecosystem and Overview views) lists the `grun` queue (running and waiting entries, with progress and estimate),
  read from `<data>/queue.json` of the apps that `grun status --json` reports (at most 4 folders, files over 1 MiB ignored).
  Without `grun`, or with a file that is not understood, nothing shows and nothing fails.
- T64: the Panel (Ecosystem view; Overview only when it runs) shows whether the `gimg` service runs, on which port and for how long,
  read with `gimg --json serve --status` (no HTTP, 5 s limit, only while those views are showing). Without `gimg`, nothing shows.
- T65: the Panel (Ecosystem view; Overview only the live one) shows the watch block `gvc` is running (model, peak temperature,
  swap peak, cooldown pause, why it was cut) and how the last one ended (ended ok, cut, interrupted; only if under 24 h ago),
  read from `<state>/watch/*.jsonl` with one `sh` command that only reads what is new (3 s limit, only while those views are
  showing). Without the folder or files, nothing shows; a `schema` with another major version than 1 shows nothing.
- T66: the background table says when each scheduled task fires next, also one that repeats after its first fire (it moves on to
  its next fire, computed from its cron expression and the scheduler's offset, and `CronList` corrects it); from 24 h on it shows
  the weekday and local time (`↻ Mon 09:03`). `session_crons` from `Stop` and `SubagentStop` hides the ones that no longer exist and
  adds a repeating one it did not know. The mini adds the nearest time (`◌ 2 scheduled · in 12m`). A cron expression the Mod does
  not understand leaves the row as `↻` without a time.

- T84: `/gvterm right` and `/gvterm bottom` (also `derecha`, `abajo`): open the Panel and say where it is; when Claude Code's layout does
  not give the asked place, they say which `/tui` (`fullscreen` or `default`) is missing. README explains it.

## 1.4.2 — Mod notes cleanup

- T83: `/gvterm sesión` and `/gvterm máquina` (with the accent, like the buttons) are accepted, in any case.
- T83: the folder-size read is guarded per check, so a slow read left from the previous check no longer delays the folder cell of the new one.
- T83: tests only: the network filters of the machine read, the folder-size read dying with its limit, and the grun view test split in four.

## 1.4.1 — Background processes cleanup

- T82: the running check is followed by the git root, so two steps run in different folders of the repository share one folder
  size read per minute and the folder cell no longer empties when the step changes; a check that is not listed in `gw.json` no
  longer shows a step name or `n/N` borrowed from the previous step.
- T82: the folder-size read stops with its 5 s limit, and a view waits up to 1 s for the check read before drawing.
- T82: a background shell that ends before its first read shows `—` in the memory cell on Linux (empty elsewhere).
- T82: a read of the Mod started through `/bin/sh` or `bash` is also left out of the process list.
- Development workflow updated to Galivelop-workflow v0.11.0.

## 1.4.0 — Background processes

- T60: on Linux, the Processes view also lists the processes under Claude Code (background shells, the check's `cargo`,
  servers) and the known services (Ollama, `llama-server`, `grun`, `gimg`, `gvoice`) with RAM, CPU and time; at most 12
  rows, display only. Windows still to be done.
- T61: on Linux, a background shell shows the RAM it uses (also the one of its container processes) and, when it ends,
  its peak (`peak 1.2 GiB`, also in the end notice).
- T61: while a check runs (`check.sh` or `pre-push`), the Processes view and Overview show its step, its time and the size
  of its folder (`Check 9/11 · cargo clippy · 40s of 2m10 · 3.6 GiB`).

## 1.3.1 — Machine and local models cleanup

- T81: a local AI model that unloads in under an hour always says «in n min» (59 at most), never a clock time.
- T81: a Machine block with nothing to show in the Panel no longer puts «…» on its button; at full screen it does when
  its detail does not fit.
- T81: the Linux machine read no longer runs `cat` per file (6 processes instead of 21 on a Steam Deck), and an empty
  or missing sensor file no longer shifts the GPU figures.
- T81: tests for the above, a smoke test of that read, for the «Local AI» row without models and for «n working» in English.

## 1.3.0 — The machine

- T58: on Linux, the Machine view also shows RAM and swap, free disk space, battery, network speed and GPU use and
  VRAM, with attention and failure marks for RAM, disk, battery and no network; the Overview's machine row shows RAM and
  whatever carries a status, and `/gvterm mini` adds one piece for each of those with a status.
- T59: the Machine view shows each local AI model's memory (VRAM and RAM), when it was loaded and when it unloads; the
  machine column counts models in a «Local AI» row (not as agents) and the status line adds `AI n`, with `●` while one
  works.
- The `Findings:` check on pull requests to `version/*` no longer fails a docs-only pull request over code that the
  base branch and `main` both changed, and it only acts on the `pull_request` event (T80).

## 1.2.5 — Plugin sweep

- The version goes up to 1.2.5.
- T79: the installer no longer counts a disabled `gvterm@inline` as installed by hand, ignores every `PATH: ` list (not only the first) when checking whether an error names a folder, and labels each timed folder read so two different reads do not share a pending one.

## 1.2.4 — Runner sweep

- The version goes up to 1.2.4.
- T78: the installer's runner computes the command `PATH` once and its test compares against it, accepts a `--x` project folder, and returns standard-input write errors (other than a broken pipe) and a writer-thread panic as `Io` errors.

## 1.2.3 — Panel tests follow-up

- The version goes up to 1.2.3.
- T77: the panel tests now require the status line to be painted, restore `/gvterm mini` after use and match the fake `process.run` by exact `argv`.

## 1.2.2 — Mod tests sweep

- The version goes up to 1.2.2.
- T76: tests for `/gvterm-full` outside fullscreen, for grun rows staying out of `/gvterm mini` and the status line, and for the worst-state mark of each Panel button (◌ and ✗ cases and the 69/70 and 84/85 °C edges).

## 1.2.1 — Mod sweep

- The version goes up to 1.2.1.
- T75: the colour thresholds are shared constants (the Panel buttons and the colours cannot diverge); context or a limit at 85 % or more gives the Session button ✗; a local AI model without GPU makes the Machine button ◌; with `OLLAMA_HOST` on another machine the `ollama_without_gpu` warning of `grun` is dropped.

## 1.2.0 — Panel views

- The version goes up to 1.2.0.
- T57: the Panel has five views (Overview, Session, Machine, Processes, Ecosystem), each with a numbered button (keys `1` to `5`), and `/gvterm <view>` opens one.
- T28: the Panel shows how far behind `origin` the branch is (or that it has no remote branch), the commit the CI run belongs to, the pace of each limit (whether it is reached before the reset), the tokens left until compaction and the oldest open question; `/gvterm mini` adds limits and branch.
- T56: the Installer no longer offers «Update» for an unreadable folder, no longer removes a foreign marketplace when a folder does not answer, does not pile up a thread per «Retry», and `nombra` treats `;` and `)` as the end of a path.
- T27: the sweep of minor findings in the Installer covers `marca.rs` (palette test included); those of `tema.rs` and `disposicion.rs` stay out by choice.

## 1.1.2 — Marketplace manifest

- The version goes up to 1.1.2.
- T55: `galivelop-product.json` describes GVTerm for the Galivelop marketplace: name, texts, icon and the downloads of
  the release.

## 1.1.1 — Fixes for 1.1.0

- The version goes up to 1.1.1.
- T54: when `OLLAMA_HOST` is set and `GRUN_OLLAMA_URL` is not, the Mod passes that address to `grun`, so both look at
  the same Ollama when it is on this machine; the `grun` version in the README has its date and source, `mod/README.md` describes the Mod as it is
  today, and a slow test is split in two.

## 1.1.0 — Help view

- The version goes up to 1.1.0.
- T44: the Installer has a Help view, in Spanish and English, and the README has the full manual of the Mod.
- T41: with galivelop-runtime's `grun` on the PATH, the background work table says who holds the GPU and the CPU and
  who is waiting for them, and marks the Ollama models loaded without a GPU turn.

## 1.0.12 — Fixes for 1.0.11

- The version goes up to 1.0.12.
- T53: with the interface in English, the message about a project folder that does not answer is in English too, and the count of failures that are not written out is `(+N)`; a folder that does not answer when the status is read is reported, and if there is no other installation the status is unknown instead of "not installed"; the folder of a failure is also named when it only appears as part of another path.

## 1.0.11 — Fixes for 1.0.10

- The version goes up to 1.0.11.
- T52: when installing fails, the failure of the main `user` install is listed first, followed by the project folders that did not answer; every affected folder is named, also those of the failures that are not written out.

## 1.0.10 — Fixes for 1.0.9

- The version goes up to 1.0.10.
- T51: reading the status looks at each project folder once and gives them 5 seconds in total, and installing or updating no longer hangs on a folder that does not answer; at most three failures are written out, followed by how many more; a failure listing the marketplaces is reported; only a folder that does not exist is reported as skipped.

## 1.0.9 — Fixes for 1.0.8

- The version goes up to 1.0.9.
- T49: installing or updating the Mod lists the project folders it skipped because they no longer exist; the installed version is the oldest among the installations that can be put back; when several commands fail, all of them are shown.
- T50: memory of the terminal emulators and of the Mod checked in a single indicative run (Konsole: Claude Code 144 MiB without the Mod, 173 MiB with it); Konsole stays.

## 1.0.8 — Fixes for 1.0.7

- The version goes up to 1.0.8.
- T47: when a `gvterm` marketplace from another source is replaced, the Mod is put back in every scope where it was, and disabled if it was disabled, and "Update" brings every installation up to date; you are warned before a folder marketplace is replaced; an unreadable `plugin.json` gives an error with its path instead of "not published".
- T48: what you see on GitHub is now in English first: the READMEs and the release notes (with the Spanish after), this changelog and the descriptions of the repo, the Mod and the marketplace.

## 1.0.7 — Installer brand assets

- The version goes up to 1.0.7.
- T42: the CHANGELOG check compares only the workspace packages in `installer/Cargo.lock`; a path dependency or a local `[patch]` no longer makes it fail.
- T43: the Installer packages (AppImage, deb and NSIS) ship `licencias/` with the notices of the crates (generated at packaging time with cargo-about 0.9.3), the three OFL fonts, Skia and the project's own license.
- T40: the Installer and its packages carry the approved GVT monogram instead of the provisional one: Linux icons (32, 64, 128 and 512), the `.ico` of the exe and of the setup program, and their own header and sidebar in the Windows setup program.
- T45: the Mod test `un refresco no espera al sondeo` waits up to 4 s instead of 300 ms and no longer fails now and then for no reason.
- T46: the Installer no longer says "up to date" with the old Mod (0.3.0) when the `gvterm` marketplace on the machine came from another source: the status offers "Update" (reading it changes nothing) and the button replaces it with the GitHub one and reinstalls the Mod if it was installed, leaving it as it was if something fails halfway.

## 1.0.6 — Fixes for 1.0.5

- The version goes up to 1.0.6.
- `scripts/check_changelog.py` also requires the entry with a detached HEAD (the `pre-push`) if a single local
  `version/*` branch points to it, compares the project's own packages in `installer/Cargo.lock` and reuses
  `workspace_version` from `scripts/check_tag_version.py` (T39).

## 1.0.5 — Fixes for 1.0.4

- `scripts/limpiar.py` does not delete a `target.borrando-<pid>` whose process is still alive and, if the main repo has
  no `scripts/limpiar.py` (submodule, bare repo), points the timer to its own; threshold tests that do not depend on the
  file system (T38).
- On a `version/X.Y.Z` branch, `scripts/check_changelog.py` requires `installer/Cargo.toml` and
  `mod/.claude-plugin/plugin.json` to carry `X.Y.Z`, so that the tag does not fail because a version was not bumped; the
  version goes up to 1.0.5 (T38).
- The `/gvterm mini` notice when another mod prevents closing the panel now says what happened: "Couldn't close the
  GVTerm panel (another mod is blocking it): summary not set." (Q-153).

## 1.0.4 — Fixes for 1.0.3

- The Installer recognizes a Mod installed by hand, and "Detail" shows the `PATH` it uses (T36).
- `scripts/limpiar.py` moves `installer/target` aside with a rename before deleting it and puts it back if cargo takes
  it at that moment; it measures size like `du` (without counting hard links twice); the `systemd` unit quotes the path,
  runs with `Nice=19` and `IOSchedulingClass=idle` and always points to the main repo, not to a worktree (T37).
- `scripts/check_changelog.py` also requires the entry on fix branches (`version/X.Y.Z`), with the done tasks of their
  roadmap section (1.0.4 retro, R1).

## 1.0.3 — Disk cleanup

- The Installer opened from the desktop (double click on the AppImage) finds `claude` in `~/.local/bin`, where the
  official installer puts it even if the desktop does not have it on the `PATH` (T35).
- `scripts/limpiar.py` empties `installer/target` when it exceeds 4 GB (if cargo is not using it), deletes `/tmp/gw-*`
  older than a day, orphaned worktrees and Claude scratchpads older than 7 days; `--simular` reports it without
  deleting, and `instalar` leaves it running daily with a `systemd --user` timer (T34).
- `installer/target` grows less: dependencies are built without debug information and the 8 integration tests with the
  normal harness go into a single binary (`installer/app/tests/integracion/`); after a clean `cargo test --workspace` it
  goes from 5.6G to 1.9G, with the same 158 tests (T34).

## 1.0.2 — Mod sweep

- The panel takes the highest temperature when there are several sensors, and the shape of a task id lives in a single
  place (T32).
- The scope of a task is also recognized when the last commit names several ids, and compactions go back to 0 after
  `/clear` (T32).
- `/gvterm mini` no longer reopens the panel, and if it cannot close it, it says so instead of taking the summary as set
  (T32).
- Local AI models are also recognized with heredoc, `<<<` and comments inside `$(…)` between quotes (T32).
- The status line is cut with "…" below 31 columns, and the theme palettes are checked against `docs/marca.md` (T32).

## 1.0.1 — Fixes from manual testing

- If `git` is missing, the Installer says so in one line instead of dumping the whole command, and the detail of a
  failing command is trimmed (T29).
- The Installer's `claude` commands have a time limit, with a readable error when it is exceeded; they start in the home
  folder and are stopped when the window is closed, so the AppImage no longer stays alive (T29).
- The status line drops whole pieces when it does not fit and always keeps the status, the branch (shortened with "…")
  and the limit percentages (T30).
- A shell that ends with a non-zero exit code shows as "✗ failed", and a row with no known start shows "—" instead of
  `0s` (T30).
- Emojis and CJK characters are measured at their real width: the next step and the tables are cut with "…" and without
  gaps (T30).
- The Installer window does not shrink below 400×360 px, so that the header does not overlap (T31).

## 1.0.0 — MVP

- First published version: the README has the Installer downloads for each system, and the Installer and the Mod go to
  1.0.0 (T14).
- The Installer is rebuilt in Rust with Freya, without Tauri, React, Node or Playwright; its packages (AppImage, deb and
  NSIS) come from cargo-packager and the no-GPU warning is native (T25).
- The Installer follows the system light or dark theme on Linux too, where winit does not report it (T26).
- The Installer, the themes and the Mod tested by hand on real Linux and Windows (T13).
- Local AI models recognize more ways of using them (after `timeout`, `env`, `nice` or `sudo` with options, `--think`,
  `OLLAMA_HOST` without a host or in IPv6), do not count the text of a heredoc or lose a prompt that starts with `<`,
  and their rows survive a failed poll (T24).

## 0.3.0 — Knowing what is being waited for

- The panel table becomes "BACKGROUND": besides subagents it holds shells, monitors, workflows and scheduled tasks,
  with a notice when they finish, and a subagent's work shows with "↳ " (T10).
- The panel opens using the whole window with `/gvterm full`, and `/gvterm mini` puts a one-row summary above the
  prompt. Table columns are as wide as their longest text, with figures aligned right, and each item shows its real
  status (T21).
- The status line says what the session is waiting for: a permission (with its tool), a question, a dialog, the usage
  limit with the time it comes back, or the background work still running (T11).
- `/gvterm-full` and `/gvterm-mini` show up in autocomplete; without full-screen mode, `full` says so and opens the
  panel wherever it fits, and the mini row and the panel are never shown together (T22).
- In a repo with Galivelop-workflow, the panel shows WORKFLOW: the next step, open questions, compactions against their
  budget, lines since the last review and the modes (T12).
- The terminal themes date and source the limits of each emulator, and the generator gives a clear error if it cannot
  write a theme (T19).
- CI goes red if a pull request to a version branch changes code without a review commit (`Findings:`) (T20).
- The panel table shows the local AI models loaded in Ollama, llama.cpp (`llama-server`) or LM Studio, with their model
  and, if the session used them from a shell, the prompt or command and "● working" while it lasts; they do not count as
  session work (T23).

## 0.2.0 — Language and brand in the Mod

- The Mod speaks like the glossary: a finished subagent says "done", a free session "ready", the "Spend" label becomes
  "Cost", the "COMPUTER" column "MACHINE", "unpushed" is amber and the current task only shows task ids (T8).
- The Mod uses the Galivelop palette, dark or light according to the Claude Code theme; tool labels are seaweed green
  (a failing one, magenta with ✗) and every status color has its icon (T9).
- The Installer brand test closes gaps: more forbidden CSS properties, inline styles from code, every token tied to its
  colors and every length unit (T16).
- The Installer screen measurement fails on JavaScript errors, keeps the Chromium sandbox except as root or in a
  container and explains what to do if Python cannot see Playwright (T17).
- The Mod shows the repo name as the project also when the session is in a worktree (T18).

## 0.1.0 — Installer

- The repo is split into `mod/`, `installer/` and `themes/`; the check fails if a `version/X.Y.0` branch, or its PR to
  `main`, lacks its entry in this file (T4).
- Galivelop terminal themes, dark (default) and light, for Konsole, Kitty, Alacritty, Ghostty, GNOME Terminal and
  Windows Terminal, generated from a single palette; not yet tried on screen (T5).
- The machine temperature also comes from `coretemp` (Intel CPU) and `radeon` (older AMD GPUs) (T15).
- Installer core: detects terminal emulators, installs and updates the Mod with `claude plugin`, compares the installed
  version with the published one and applies or removes the ticked themes (T6).
- Installer interface with Tauri v2 and the Galivelop brand, for Linux and Windows, with packages built when a `vX.Y.Z`
  tag is published; the "GVT" icon is provisional (T7).

## 0.0.0 — Design (not published)

- Galivelop-workflow v0.10.1 development workflow (T1).
- Glossary, decisions in `docs/adr/` and roadmap from 0.0 to 1.0 (T2).
- Galivelop Terminal brand in `docs/marca.md`; status colors change to amber and magenta (T3).
