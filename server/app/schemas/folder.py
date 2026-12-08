from pydantic import BaseModel


class FolderEntry(BaseModel):
    name: str
    path: str


class FolderListing(BaseModel):
    path: str
    # Empty at the top folder, where there is nowhere further up to go.
    parent: str | None
    folders: list[FolderEntry]
