from typing import Optional

from pydantic import BaseModel, Field


class GenerateContentInput(BaseModel):
    type: str
    custom_type: Optional[str] = None
    prompt: str
    language: str = "it"


class GenerateImageInput(BaseModel):
    prompt: str
    type: Optional[str] = None
    cleanup: bool = False
    artwork_context: bool = False
    name: str = ""
    description: str = ""
    story: str = ""
    attributes: dict = Field(default_factory=dict)
    reference_ids: list[str] = Field(default_factory=list)
    language: str = "it"
