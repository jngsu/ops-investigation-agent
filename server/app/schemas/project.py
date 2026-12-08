from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

# Surrounding spaces are dropped, so a name of only spaces is rejected.
ProjectName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class ProjectCreate(BaseModel):
    name: ProjectName
    path: str = Field(min_length=1)


class ProjectUpdate(BaseModel):
    name: ProjectName


class Project(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    path: str
