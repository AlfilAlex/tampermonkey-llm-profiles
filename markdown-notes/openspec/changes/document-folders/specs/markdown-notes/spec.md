# Document folders

## ADDED Requirements

### Requirement: Dedicated folder for each new Markdown note
New Markdown documents SHALL be saved at `<normalized filename stem>/<normalized filename>` within the authorized root.

#### Scenario: First save
- GIVEN a new note named `Redes.md`
- WHEN the user saves it successfully
- THEN the document SHALL exist at `Redes/Redes.md`.

#### Scenario: Save changes
- GIVEN the note has been saved at `Redes/Redes.md`
- WHEN the user saves again without renaming
- THEN the same relative path SHALL be updated.

#### Scenario: Save under a different name
- WHEN the author changes the name of a non-adopted document and saves
- THEN the new target SHALL use its own corresponding folder
- AND the previous file SHALL NOT be deleted.

### Requirement: Relative-path identity and backward-compatible library
Markdown Notes SHALL identify documents by their relative path within the authorized root and support both legacy root files and Markdown files one directory deep.

#### Scenario: Identical basenames in separate folders
- GIVEN two Markdown files have the same basename in different directories
- WHEN the library is opened
- THEN the entries SHALL be distinguishable by their relative paths
- AND selecting or linking one SHALL NOT select or link the other.

#### Scenario: Existing linked file
- GIVEN a previously linked root-level Markdown file or an adopted nested file
- WHEN the user edits and saves it
- THEN the original path SHALL remain unchanged
- AND existing link and provenance behavior SHALL be retained.

#### Scenario: Legacy saved draft
- GIVEN a persisted draft previously saved a root-level file and that file still exists
- WHEN the draft is saved with the same name
- THEN the existing root file SHALL be updated rather than silently duplicated or moved.

### Requirement: Bounded safe filesystem paths
All document reads and writes SHALL resolve validated relative path segments inside the authorized root.

#### Scenario: Invalid path
- WHEN a path contains traversal segments or invalid separators
- THEN the operation SHALL fail without accessing a file outside the authorized root.

#### Scenario: Existing unrelated target
- GIVEN a new note's destination file already exists
- WHEN saving without adopting that file
- THEN the save SHALL refuse to overwrite it.
