# Proposal: One folder per newly generated Markdown document

## Why
Keep each newly generated note in its own directory so that related materials can be organized beside it without mixing documents at the root.

## What changes
- Save new `Topic.md` as `Topic/Topic.md` relative to the selected root, using the existing normalized filename stem.
- Subsequent saves update the same file. If a new note is saved under another name, create the corresponding folder and leave the previous document untouched.
- Discover both root-level legacy Markdown files and Markdown files one directory below the selected root.
- Use relative paths as library and link identities so identical filenames in different folders remain distinct.
- Preserve existing documents in place, including adopted documents and previously saved root-level notes. No automatic migration or deletion.
- Keep ChatGPT and Udemy support in one userscript; no storage schema version bump.

## Impact
The filesystem helper, saved draft metadata, library and associations change. No remote requests or changes to Markdown format. Existing saved notes remain readable.
