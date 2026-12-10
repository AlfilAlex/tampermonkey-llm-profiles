# Manual QA — Dedicated document folders (v1.14.0)

Use a new disposable test folder in desktop Chrome/Edge with Tampermonkey.

1. Create a new Libre note named `Redes AWS` and save. Verify the only newly created Markdown file is `Redes AWS/Redes AWS.md` relative to the chosen root.
2. Edit and save again, reload the page, and save again. Confirm the same path is updated rather than duplicated.
3. In a non-adopted note, change the name to `Redes II` and save. Confirm both documents remain on disk in their respective folders.
4. Create root-level `Legacy.md` and `A/Legacy.md` and `B/Legacy.md` manually. Open the library. All three must appear as different entries. Preview, link, adopt and save one nested document, then confirm the other two are unchanged.
5. Open a legacy saved draft from v1.13.0 with an existing root file. Save without changing its name and confirm it stays at the root.
6. In a different chat or video, adopt a previously created nested document. Confirm the original metadata and file path are retained. Change it externally and check that the stale shared save is rejected.
7. Attempt to create a new note whose nested destination already exists. It must not silently overwrite the existing file.
8. Deny write permission and check the error and local draft preservation. A failed creation may leave an empty folder or file; do not delete user files automatically.
9. Repeat first save and library adoption on ChatGPT and Udemy (authorize the same test folder separately).

## Local regression commands

From the repository root, with Node.js installed:

```bash
node --check markdown-notes/chatgpt-markdown-notes.user.js
node --test markdown-notes/tests/document-folders.test.cjs
```

These checks do not modify the real notes directory. Tests use mocked
filesystem handles and verify naming, path validation, legacy files,
independent destinations and abort behavior. A passing result is not proof
of real browser permission behavior or atomic multi-tab writes.
