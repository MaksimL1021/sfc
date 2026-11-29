"""Shape-preserving answers exchanged between progress and the exam grader."""

from typing import Annotated

from pydantic import Field, StringConstraints

Cell = Annotated[str, StringConstraints(max_length=2048)]
AnswerGrid = Annotated[list[Annotated[list[Cell], Field(max_length=32)]], Field(max_length=100)]
