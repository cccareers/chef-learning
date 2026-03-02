# 04 - Learning Workspace Enhancements

## Feature Request Task List

- [x] Extend lesson metadata with workspace policy (`visibleFiles`, capabilities)
- [x] Enforce runtime validation for `workspace.visibleFiles`
- [x] Default capabilities to code-only (`preview=false`, `database=false`, `terminal=false`)
- [x] Wire learning workspace policy into learn route lifecycle
- [x] Hide Preview/Database/Terminal controls by lesson capability flags
- [x] Restrict visible file tree to explicit lesson allowlist
- [x] Prevent selecting non-allowlisted files in learning mode
- [x] Update seeded lesson metadata to include `workspace.visibleFiles`
- [x] Add tests for metadata validation/defaults
- [x] Add tests for file allowlist utilities

## Per-File Change Map

- `app/lib/learning/types.ts`
  - Added `LessonWorkspaceConfig` and `LessonWorkspaceCapabilities` to metadata contract.
- `app/lib/learning/curriculum.ts`
  - Added parser/validation for `workspace`.
  - Added capability defaults to code-only when omitted.
- `app/lib/stores/learningWorkspacePolicy.ts`
  - Added scoped learning policy store.
  - Added helpers for allowlist normalization and file map filtering.
- `app/components/learn/LearnWorkspace.tsx`
  - Sets/clears learning policy only for `/learn/*` lifecycle.
  - Uses lesson allowlist default file for initial selection.
- `app/components/workbench/Workbench.client.tsx`
  - Applies capability gates for preview/database/terminal controls.
  - Filters file map to visible allowlist in learning mode.
  - Guards file selection against non-allowlisted paths.
- `app/components/workbench/EditorPanel.tsx`
  - Supports disabling terminal panel entirely for code-only lessons.
- `curriculum/js-ts/intro-variables/metadata.json`
  - Added `workspace.visibleFiles`.
- `curriculum/js-ts/functions-basics/metadata.json`
  - Added `workspace.visibleFiles`.
- `app/lib/learning/curriculum.test.ts`
  - Added tests for required workspace metadata and default capabilities.
- `app/lib/stores/learningWorkspacePolicy.test.ts`
  - Added tests for allowlist path normalization and filtering behavior.

## Rollout Guidance For Future Lessons

Add this block to each lesson `metadata.json`:

```json
"workspace": {
  "visibleFiles": ["src/lesson.ts"],
  "capabilities": {
    "preview": false,
    "database": false,
    "terminal": false
  }
}
```

Notes:
- `visibleFiles` is required and should be explicit.
- Omit `capabilities` to inherit code-only defaults.
- Enable `preview` only for lessons that need browser output.
- Enable `database` only in later data-focused lessons.

## QA Checklist

- [ ] Open `/learn/js-ts/intro-variables`
- [ ] Confirm only allowlisted files appear in Code panel
- [ ] Confirm Preview tab is hidden by default
- [ ] Confirm Database tab is hidden by default
- [ ] Confirm Terminal toggle/panel is hidden by default
- [ ] Confirm lesson still runs visible checks and submit flow
- [ ] For an opt-in lesson, verify enabled capabilities render correctly
