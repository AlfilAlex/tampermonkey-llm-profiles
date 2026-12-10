# Design

Normalize only new names with the existing filename sanitizer. Derive `<stem>/<filename>` for a new save. Store the last successfully written relative path and root identity separately from the visible filename. For legacy state with no saved path, continue editing a matching existing root file if the draft previously recorded that filename; otherwise use the new layout.

Relative paths accept exactly one filename or a directory plus filename, reject empty/dot/traversal segments, backslashes and control characters, and resolve via File System Access handles, not OS paths. Library enumeration covers root Markdown and direct subdirectories; it does not recurse indefinitely. Library links and shared-file references use the relative path; existing flat string references remain valid. Adopted documents retain their original path, basename and snapshot. New documents must not overwrite an unrelated existing target. No folders are renamed or deleted automatically.

A captured root handle is used for asynchronous writes. Retain existing permission handling, draft persistence and stale shared-file checks. Test nested paths, duplicate basenames, legacy root files, and permission/write failures with mock filesystem handles; verify actual Chrome/Tampermonkey integration manually.
