from pathlib import Path

from ..config import get_browse_root
from ..exceptions.folder import FolderNotFoundError, FolderOutsideRootError
from ..schemas.folder import FolderEntry, FolderListing


def is_inside(folder: Path, root: Path) -> bool:
    return folder == root or root in folder.parents


def list_folders(path: str | None) -> FolderListing:
    """List the visible subfolders of a folder inside the browse root."""
    root = get_browse_root()
    # Resolving first means a symlink cannot lead outside the root.
    folder = Path(path).expanduser().resolve() if path else root

    if not is_inside(folder, root):
        raise FolderOutsideRootError()
    if not folder.is_dir():
        raise FolderNotFoundError()

    entries = []
    try:
        children = sorted(folder.iterdir(), key=lambda child: child.name.casefold())
    except PermissionError:
        children = []

    for child in children:
        if child.name.startswith("."):
            continue
        try:
            visible = child.is_dir() and is_inside(child.resolve(), root)
        except OSError:
            visible = False
        if visible:
            entries.append(FolderEntry(name=child.name, path=str(child)))

    return FolderListing(
        path=str(folder),
        parent=None if folder == root else str(folder.parent),
        folders=entries,
    )
