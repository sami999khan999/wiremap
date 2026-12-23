---
title: FolderCut
description: How a project's files are grouped into folders, by size or by depth, and what opening a folder does.
---

# FolderCut

`FolderCut.of(paths, { depth, open })` says which folders are drawn and which files each one holds.

- **Automatic** (`depth: FolderCut.AUTOMATIC`, which is 0) takes the folder with the most files
  apart, again and again, until about 36 folders show. A big `src` shows its parts and a small
  `docs` stays one.
- **By depth** groups files by their first `depth` segments: 2 is `src/users`.

**Opening** a folder with up to 30 files, or with no folders in it, lists its files. A larger one is
taken apart into the folders below it, in both modes, because a list of hundreds of files cannot be
read. `split` names the folders taken apart, and `around` finds the one to close again.

`FolderCut.opening(paths, options, file)` gives the folders to open for one file to show. A link to a
file uses it.

`names()` gives each folder the shortest end of its path that tells it apart: `ui`, or `ui/src` where
another folder is called `src` too.
